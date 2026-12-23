import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildPaginatedResponse,
  buildUpdateAudit,
  type PaginatedResponse,
} from '../../common';
import { AlfrescoService } from '../../integrations/alfresco';
import { AuditoriaService } from '../auditoria';
import type { AuthenticatedUser } from '../auth';
import { ParametrosRepositorioService } from '../catalogos/services/parametros-repositorio.service';
import { PlantillasService } from '../catalogos/services/plantillas.service';
import type {
  CreateExpedienteDto,
  ListExpedientesQueryDto,
  RelacionarProyectoDto,
  UpdateExpedienteDto,
} from './dto/expediente.dto';
import { Expediente, ExpedienteEstado } from './entities/expediente.entity';
import { ProyectoHistorialNombre } from './entities/proyecto-historial-nombre.entity';
import { ProyectoRelacionado } from './entities/proyecto-relacionado.entity';

@Injectable()
export class ExpedientesService {
  private readonly logger = new Logger(ExpedientesService.name);

  constructor(
    @InjectRepository(Expediente)
    private readonly expedienteRepo: Repository<Expediente>,
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional()
    @InjectRepository(ProyectoHistorialNombre)
    private readonly historialNombreRepo?: Repository<ProyectoHistorialNombre>,
    @Optional()
    @InjectRepository(ProyectoRelacionado)
    private readonly relacionadoRepo?: Repository<ProyectoRelacionado>,
    @Optional() private readonly plantillasService?: PlantillasService,
    @Optional() private readonly dataSource?: DataSource,
    @Optional()
    private readonly parametrosService?: ParametrosRepositorioService,
  ) {}

  private async getPrefijoProyecto(): Promise<string> {
    if (!this.parametrosService) {
      throw new BadRequestException(
        'No hay acceso a los parámetros del repositorio.',
      );
    }
    return this.parametrosService.getRequerido('PROYECTO_PREFIJO');
  }

  async previewNextCodigo(): Promise<{ codigoSugerido: string }> {
    const prefijo = await this.getPrefijoProyecto();
    const digitos =
      (await this.parametrosService
        ?.getNumero('PROYECTO_CORRELATIVO_DIGITOS', 3)
        .catch(() => 3)) ?? 3;

    if (!this.dataSource) {
      return { codigoSugerido: `${prefijo}-${'1'.padStart(digitos, '0')}` };
    }
    const rows = await this.dataSource.query<Array<{ ultimo_numero: number }>>(
      `SELECT ultimo_numero FROM correlativos_proyectos WHERE prefijo = $1`,
      [prefijo],
    );
    const next = (rows[0]?.ultimo_numero ?? 0) + 1;
    return {
      codigoSugerido: `${prefijo}-${String(next).padStart(digitos, '0')}`,
    };
  }

  private async reserveNextProyectoCodigo(): Promise<string> {
    const prefijo = await this.getPrefijoProyecto();
    const digitos =
      (await this.parametrosService
        ?.getNumero('PROYECTO_CORRELATIVO_DIGITOS', 3)
        .catch(() => 3)) ?? 3;

    if (!this.dataSource) {
      throw new BadRequestException(
        'El código del proyecto es obligatorio cuando no hay generador de correlativos disponible.',
      );
    }
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        `INSERT INTO correlativos_proyectos (prefijo, ultimo_numero)
         VALUES ($1, 0)
         ON CONFLICT (prefijo) DO NOTHING`,
        [prefijo],
      );
      const rows = await manager.query<Array<{ ultimo_numero: number }>>(
        `UPDATE correlativos_proyectos
         SET ultimo_numero = ultimo_numero + 1, updated_at = NOW()
         WHERE prefijo = $1
         RETURNING ultimo_numero`,
        [prefijo],
      );
      const num = rows[0]?.ultimo_numero ?? 1;
      return `${prefijo}-${String(num).padStart(digitos, '0')}`;
    });
  }

  async create(
    dto: CreateExpedienteDto,
    user: AuthenticatedUser,
  ): Promise<Expediente> {
    let codigo = dto.codigo?.trim().toUpperCase() || null;

    if (!codigo) {
      codigo = await this.reserveNextProyectoCodigo();
    }

    const existing = await this.expedienteRepo.findOne({ where: { codigo } });
    if (existing) {
      throw new ConflictException(
        `Ya existe un expediente registrado con el código "${codigo}".`,
      );
    }

    if (dto.parentFolderId) {
      await this.alfrescoService.assertUserNodePermission(
        dto.parentFolderId,
        user,
        'create',
      );
    }

    const currentYear = new Date().getFullYear();
    const folder = await this.alfrescoService.createFolder({
      name: codigo,
      parentId: dto.parentFolderId,
      relativePath: dto.parentFolderId ? undefined : `Expedientes/${currentYear}`,
      title: dto.titulo.trim(),
      description: dto.descripcion?.trim(),
      autoRename: false,
    });

    const alfrescoPath = folder.path?.name
      ? `${folder.path.name}/${folder.name}`
      : folder.name;

    const entity = this.expedienteRepo.create({
      codigo,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      tipoProyecto: dto.tipoProyecto?.trim() ?? null,
      responsableUnidad: dto.responsableUnidad?.trim() ?? null,
      plantillaCarpetaId: dto.plantillaCarpetaId ?? null,
      estado: dto.estado ?? ExpedienteEstado.BORRADOR,
      alfrescoFolderId: folder.id,
      alfrescoPath,
      ...buildCreateAudit(user),
    });

    try {
      const saved = await this.expedienteRepo.save(entity);

      if (dto.plantillaCarpetaId && this.plantillasService) {
        try {
          await this.plantillasService.applyPlantilla(
            dto.plantillaCarpetaId,
            { targetFolderId: folder.id },
            user.username,
          );
        } catch (tplError) {
          this.logger.warn(
            `Proyecto ${saved.codigo} creado, pero falló aplicar plantilla ${dto.plantillaCarpetaId}: ${
              tplError instanceof Error ? tplError.message : String(tplError)
            }`,
          );
        }
      }

      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'EXPEDIENTE_CREADO',
        recursoTipo: 'EXPEDIENTE',
        recursoId: saved.id,
        recursoNombre: `${saved.codigo} - ${saved.titulo}`,
        detalle: {
          tipoProyecto: saved.tipoProyecto,
          responsableUnidad: saved.responsableUnidad,
          plantillaCarpetaId: saved.plantillaCarpetaId,
        },
      });
      return saved;
    } catch (error) {
      await this.cleanupAlfrescoFolder(folder.id);
      throw error;
    }
  }

  async findAll(
    query: ListExpedientesQueryDto,
    user?: AuthenticatedUser,
  ): Promise<PaginatedResponse<Expediente>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.expedienteRepo
      .createQueryBuilder('expediente')
      .orderBy('expediente.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (user && !this.alfrescoService.isAppAdmin(user)) {
      const userSites = await this.alfrescoService
        .listUserSites(user.username)
        .catch(() => []);
      const sitePathClauses = userSites.map(
        (_, index) => `expediente.alfrescoPath LIKE :sitePath${index}`,
      );
      const sitePathParams = Object.fromEntries(
        userSites.map((site, index) => [
          `sitePath${index}`,
          `%/Sites/${site.id}/%`,
        ]),
      );

      if (sitePathClauses.length > 0) {
        qb.andWhere(
          `(expediente.creadoPor = :currentUsername OR ${sitePathClauses.join(' OR ')})`,
          {
            currentUsername: user.username,
            ...sitePathParams,
          },
        );
      } else {
        qb.andWhere('expediente.creadoPor = :currentUsername', {
          currentUsername: user.username,
        });
      }
    }

    if (query.estado) {
      qb.andWhere('expediente.estado = :estado', { estado: query.estado });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(expediente.codigo ILIKE :term OR expediente.titulo ILIKE :term)',
        { term },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResponse(data, total, page, limit);
  }

  async findOne(id: string, user?: AuthenticatedUser): Promise<Expediente> {
    const expediente = await this.expedienteRepo.findOne({
      where: { id },
      relations: { documentos: true },
    });

    if (!expediente) {
      throw new NotFoundException(`No se encontró el expediente con ID "${id}".`);
    }

    if (user && expediente.alfrescoFolderId) {
      await this.alfrescoService.assertUserNodePermission(
        expediente.alfrescoFolderId,
        user,
        'read',
        { ownerUsername: expediente.creadoPor },
      );
    }

    return expediente;
  }

  async update(
    id: string,
    dto: UpdateExpedienteDto,
    user: AuthenticatedUser,
  ): Promise<Expediente> {
    const expediente = await this.findOne(id);

    if (
      expediente.estado === ExpedienteEstado.CERRADO &&
      !this.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        'No se puede modificar un expediente que se encuentra en estado CERRADO.',
      );
    }

    if (expediente.alfrescoFolderId) {
      await this.alfrescoService.assertUserNodePermission(
        expediente.alfrescoFolderId,
        user,
        'edit',
        { ownerUsername: expediente.creadoPor },
      );
    }

    const nombreAnterior = expediente.titulo;
    if (dto.titulo !== undefined) {
      expediente.titulo = dto.titulo.trim();
    }
    if (dto.descripcion !== undefined) {
      expediente.descripcion = dto.descripcion.trim();
    }
    if (dto.tipoProyecto !== undefined) {
      expediente.tipoProyecto = dto.tipoProyecto.trim() || null;
    }
    if (dto.responsableUnidad !== undefined) {
      expediente.responsableUnidad = dto.responsableUnidad.trim() || null;
    }
    if (dto.estado !== undefined) {
      expediente.estado = dto.estado;
    }

    Object.assign(expediente, buildUpdateAudit(user));

    if (
      expediente.alfrescoFolderId &&
      (dto.titulo !== undefined || dto.descripcion !== undefined)
    ) {
      await this.alfrescoService.updateNode(expediente.alfrescoFolderId, {
        title: dto.titulo?.trim(),
        description: dto.descripcion?.trim(),
      });
    }

    const saved = await this.expedienteRepo.save(expediente);

    if (
      dto.titulo !== undefined &&
      nombreAnterior !== saved.titulo &&
      this.historialNombreRepo
    ) {
      await this.historialNombreRepo.save(
        this.historialNombreRepo.create({
          expedienteId: saved.id,
          nombreAnterior,
          nombreNuevo: saved.titulo,
          motivo: dto.motivoCambioNombre?.trim() || null,
          ...buildCreateAudit(user),
        }),
      );
    }

    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'EXPEDIENTE_ACTUALIZADO',
      recursoTipo: 'EXPEDIENTE',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.titulo}`,
      detalle: { estado: saved.estado },
    });
    return saved;
  }

  async getHistorialNombres(id: string): Promise<ProyectoHistorialNombre[]> {
    await this.findOne(id);
    if (!this.historialNombreRepo) return [];
    return this.historialNombreRepo.find({
      where: { expedienteId: id },
      order: { createdAt: 'DESC' },
    });
  }

  async listRelacionados(id: string): Promise<ProyectoRelacionado[]> {
    await this.findOne(id);
    if (!this.relacionadoRepo) return [];
    return this.relacionadoRepo.find({
      where: [{ proyectoId: id }, { proyectoRelacionadoId: id }],
      relations: { proyecto: true, proyectoRelacionado: true },
      order: { createdAt: 'DESC' },
    });
  }

  async addRelacionado(
    id: string,
    dto: RelacionarProyectoDto,
    user: AuthenticatedUser,
  ): Promise<ProyectoRelacionado> {
    if (id === dto.proyectoRelacionadoId) {
      throw new BadRequestException(
        'Un proyecto no puede relacionarse consigo mismo.',
      );
    }
    const [origen, destino] = await Promise.all([
      this.findOne(id),
      this.findOne(dto.proyectoRelacionadoId),
    ]);

    if (!this.relacionadoRepo) {
      throw new BadRequestException(
        'Repositorio de proyectos relacionados no disponible.',
      );
    }

    const existing = await this.relacionadoRepo.findOne({
      where: [
        { proyectoId: origen.id, proyectoRelacionadoId: destino.id },
        { proyectoId: destino.id, proyectoRelacionadoId: origen.id },
      ],
    });
    if (existing) {
      throw new ConflictException(
        `Los proyectos "${origen.codigo}" y "${destino.codigo}" ya están relacionados.`,
      );
    }

    const saved = await this.relacionadoRepo.save(
      this.relacionadoRepo.create({
        proyectoId: origen.id,
        proyectoRelacionadoId: destino.id,
        tipoRelacion: dto.tipoRelacion?.trim() || null,
        descripcion: dto.descripcion?.trim() || null,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'PROYECTO_RELACIONADO_CREADO',
      recursoTipo: 'EXPEDIENTE',
      recursoId: origen.id,
      recursoNombre: `${origen.codigo} <-> ${destino.codigo}`,
      detalle: { tipoRelacion: saved.tipoRelacion },
    });

    return saved;
  }

  async removeRelacionado(
    id: string,
    relacionadoId: string,
    user: AuthenticatedUser,
  ): Promise<void> {
    if (!this.relacionadoRepo) return;
    const relation = await this.relacionadoRepo.findOne({
      where: [
        { proyectoId: id, proyectoRelacionadoId: relacionadoId },
        { proyectoId: relacionadoId, proyectoRelacionadoId: id },
      ],
    });
    if (!relation) {
      throw new NotFoundException(
        'No se encontró la relación entre los proyectos indicados.',
      );
    }
    await this.relacionadoRepo.remove(relation);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'PROYECTO_RELACIONADO_ELIMINADO',
      recursoTipo: 'EXPEDIENTE',
      recursoId: id,
      recursoNombre: `${id} <-> ${relacionadoId}`,
    });
  }

  async remove(
    id: string,
    permanent = false,
    user?: AuthenticatedUser,
  ): Promise<void> {
    const expediente = await this.findOne(id);

    if (
      user &&
      expediente.estado === ExpedienteEstado.CERRADO &&
      !this.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        'No se puede eliminar un expediente que se encuentra en estado CERRADO.',
      );
    }

    if (expediente.alfrescoFolderId) {
      if (user) {
        try {
          await this.alfrescoService.assertUserNodePermission(
            expediente.alfrescoFolderId,
            user,
            'delete',
            { ownerUsername: expediente.creadoPor },
          );
        } catch (error) {
          const isOwnerOrAdmin =
            this.alfrescoService.isAppAdmin(user) ||
            expediente.creadoPor?.toLowerCase() === user.username.toLowerCase();
          if (!(error instanceof NotFoundException && isOwnerOrAdmin)) {
            throw error;
          }
        }
      }

      try {
        await this.alfrescoService.deleteNode(
          expediente.alfrescoFolderId,
          permanent,
        );
      } catch (error) {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
        this.logger.warn(
          `La carpeta ${expediente.alfrescoFolderId} ya no existía en Alfresco al eliminar expediente ${id}.`,
        );
      }
    }

    await this.expedienteRepo.remove(expediente);
    if (user) {
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'EXPEDIENTE_ELIMINADO',
        recursoTipo: 'EXPEDIENTE',
        recursoId: expediente.id,
        recursoNombre: `${expediente.codigo} - ${expediente.titulo}`,
        detalle: { permanent },
      });
    }
  }

  private async cleanupAlfrescoFolder(folderId: string): Promise<void> {
    try {
      await this.alfrescoService.deleteNode(folderId, true);
    } catch (cleanupError) {
      this.logger.warn(
        `No se pudo revertir la carpeta ${folderId} en Alfresco tras error de BD: ${
          cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
        }`,
      );
    }
  }
}
