import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { buildCreateAudit, buildUpdateAudit } from '../../../common';
import {
  AlfrescoService,
  carpetaContenedora,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { PlantillasService } from '../../catalogos/services/plantillas.service';
import type {
  CreateExpedienteDto,
  UpdateExpedienteDto,
} from '../dto/expediente.dto';
import { Expediente, ExpedienteEstado } from '../entities/expediente.entity';
import { ProyectoHistorialNombre } from '../entities/proyecto-historial-nombre.entity';
import { ProyectoRelacionado } from '../entities/proyecto-relacionado.entity';
import { ExpedientesBase } from './expedientes.base';
import { ExpedientesCodigos } from './expedientes-codigos';
import { ExpedientesConsultas } from './expedientes-consultas';

export class ExpedientesCambios extends ExpedientesBase {
  constructor(
    private readonly codigos: ExpedientesCodigos,
    private readonly consultas: ExpedientesConsultas,
    expedienteRepo: Repository<Expediente>,
    alfrescoService: AlfrescoService,
    auditoriaService?: AuditoriaService,
    historialNombreRepo?: Repository<ProyectoHistorialNombre>,
    relacionadoRepo?: Repository<ProyectoRelacionado>,
    plantillasService?: PlantillasService,
    dataSource?: DataSource,
    parametrosService?: ParametrosRepositorioService,
  ) {
    super(
      expedienteRepo,
      alfrescoService,
      auditoriaService,
      historialNombreRepo,
      relacionadoRepo,
      plantillasService,
      dataSource,
      parametrosService,
    );
  }

  async create(
    dto: CreateExpedienteDto,
    user: AuthenticatedUser,
  ): Promise<Expediente> {
    let codigo = dto.codigo?.trim().toUpperCase() || null;

    if (!codigo) {
      codigo = await this.codigos.reserveNextProyectoCodigo();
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
      relativePath: dto.parentFolderId
        ? undefined
        : `Expedientes/${currentYear}`,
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
        nodosModificados: [folder.id, folder.parentId],
      });
      return saved;
    } catch (error) {
      await this.cleanupAlfrescoFolder(folder.id);
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateExpedienteDto,
    user: AuthenticatedUser,
  ): Promise<Expediente> {
    const expediente = await this.consultas.findOne(id);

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

    const cambiaCarpeta =
      dto.titulo !== undefined || dto.descripcion !== undefined;
    if (expediente.alfrescoFolderId && cambiaCarpeta) {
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
      nodosModificados: cambiaCarpeta ? [saved.alfrescoFolderId] : [],
    });
    return saved;
  }

  async remove(
    id: string,
    permanent = false,
    user?: AuthenticatedUser,
  ): Promise<void> {
    const expediente = await this.consultas.findOne(id);

    if (
      user &&
      expediente.estado === ExpedienteEstado.CERRADO &&
      !this.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        'No se puede eliminar un expediente que se encuentra en estado CERRADO.',
      );
    }

    let carpetaPadre: string | undefined;
    if (expediente.alfrescoFolderId) {
      carpetaPadre = await carpetaContenedora(
        this.alfrescoService,
        expediente.alfrescoFolderId,
      );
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
        nodosModificados: [carpetaPadre],
      });
    }
  }
}
