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
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildPaginatedResponse,
  buildUpdateAudit,
  type PaginatedResponse,
} from '../../common';
import { AlfrescoService } from '../../integrations/alfresco';
import { AuditoriaService } from '../auditoria';
import type { AuthenticatedUser } from '../auth';
import { CatalogosService, CorrelativoEntidad } from '../catalogos';
import type {
  CreateExpedienteDto,
  ListExpedientesQueryDto,
  UpdateExpedienteDto,
} from './dto/expediente.dto';
import { Expediente, ExpedienteEstado } from './entities/expediente.entity';

@Injectable()
export class ExpedientesService {
  private readonly logger = new Logger(ExpedientesService.name);

  constructor(
    @InjectRepository(Expediente)
    private readonly expedienteRepo: Repository<Expediente>,
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly catalogosService?: CatalogosService,
  ) {}

  async create(
    dto: CreateExpedienteDto,
    user: AuthenticatedUser,
  ): Promise<Expediente> {
    let codigo = dto.codigo?.trim() || null;

    if (codigo) {
      const existing = await this.expedienteRepo.findOne({ where: { codigo } });
      if (existing) {
        throw new ConflictException(
          `Ya existe un expediente registrado con el código "${codigo}".`,
        );
      }
    }

    if (dto.parentFolderId) {
      await this.alfrescoService.assertUserNodePermission(
        dto.parentFolderId,
        user,
        'create',
      );
    }

    if (this.catalogosService) {
      const resolved = await this.catalogosService.resolverCodigoParaCreacion({
        entidad: CorrelativoEntidad.EXPEDIENTE,
        codigoManual: codigo,
      });
      codigo = resolved.codigo;
      if (codigo && resolved.emitido) {
        const dup = await this.expedienteRepo.findOne({ where: { codigo } });
        if (dup) {
          throw new ConflictException(
            `El correlativo generado "${codigo}" ya existe. Ajuste el contador de la serie en Catálogos → Correlativos.`,
          );
        }
      }
    }

    if (!codigo) {
      throw new BadRequestException(
        'El código del expediente es obligatorio (o configure una serie correlativa automática para expedientes).',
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
      estado: dto.estado ?? ExpedienteEstado.BORRADOR,
      alfrescoFolderId: folder.id,
      alfrescoPath,
      ...buildCreateAudit(user),
    });

    try {
      const saved = await this.expedienteRepo.save(entity);
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'EXPEDIENTE_CREADO',
        recursoTipo: 'EXPEDIENTE',
        recursoId: saved.id,
        recursoNombre: `${saved.codigo} - ${saved.titulo}`,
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

    if (dto.titulo !== undefined) {
      expediente.titulo = dto.titulo.trim();
    }
    if (dto.descripcion !== undefined) {
      expediente.descripcion = dto.descripcion.trim();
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
