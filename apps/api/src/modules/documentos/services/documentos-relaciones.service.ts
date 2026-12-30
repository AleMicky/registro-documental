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
import { buildCreateAudit, buildUpdateAudit } from '../../../common';
import {
  AlfrescoAsociacionesService,
  AlfrescoService,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import type { CrearRelacionDocumentoDto } from '../dto/relacion-documento.dto';
import { CatTipoRelacionDocumento } from '../entities/cat-tipo-relacion-documento.entity';
import { DocumentoRelacion } from '../entities/documento-relacion.entity';
import type { Documento } from '../entities/documento.entity';
import type { DocumentoRelacionItem } from '../types/relaciones.types';
import { DocumentosAccessService } from './documentos-access.service';

// Definidos en el modelo de contenido `ende-documental-model.xml`.
const ASOCIACION = 'ende:documentoRelacionado';
const ASPECTO_ORIGEN = 'ende:fichaDocumental';

@Injectable()
export class DocumentosRelacionesService {
  private readonly logger = new Logger(DocumentosRelacionesService.name);

  constructor(
    @InjectRepository(DocumentoRelacion)
    private readonly relacionRepo: Repository<DocumentoRelacion>,
    @InjectRepository(CatTipoRelacionDocumento)
    private readonly tipoRepo: Repository<CatTipoRelacionDocumento>,
    private readonly accessService: DocumentosAccessService,
    private readonly alfrescoService: AlfrescoService,
    private readonly asociaciones: AlfrescoAsociacionesService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  listTipos(): Promise<CatTipoRelacionDocumento[]> {
    return this.tipoRepo.find({
      where: { activo: true },
      order: { nombre: 'ASC' },
    });
  }

  /** Omite las relaciones cuyo otro documento el usuario no puede ver. */
  async list(
    documentoId: string,
    user: AuthenticatedUser,
  ): Promise<DocumentoRelacionItem[]> {
    await this.accessService.findOne(documentoId, user);
    const relaciones = await this.relacionRepo.find({
      where: [{ origenId: documentoId }, { destinoId: documentoId }],
      relations: { tipo: true },
      order: { createdAt: 'DESC' },
    });

    const items = await Promise.all(
      relaciones.map(async (relacion) => {
        const saliente = relacion.origenId === documentoId;
        const otro = await this.findVisible(
          saliente ? relacion.destinoId : relacion.origenId,
          user,
        );
        return otro ? this.toItem(relacion, otro, saliente) : null;
      }),
    );
    return items.filter((item) => item !== null);
  }

  async create(
    documentoId: string,
    dto: CrearRelacionDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<DocumentoRelacionItem> {
    if (documentoId === dto.destinoId) {
      throw new BadRequestException(
        'Un documento no puede relacionarse consigo mismo.',
      );
    }
    const origen = await this.accessService.findOne(documentoId, user);
    await this.accessService.assertPuedeEditar(origen, user);
    const destino = await this.accessService.findOne(dto.destinoId, user);

    const tipo = await this.tipoRepo.findOne({
      where: { id: dto.tipoId, activo: true },
    });
    if (!tipo) {
      throw new BadRequestException('El tipo de relación no está disponible.');
    }

    const llave = {
      origenId: origen.id,
      destinoId: destino.id,
      tipoId: tipo.id,
    };
    if (await this.relacionRepo.findOne({ where: llave })) {
      throw new ConflictException('Esa relación ya está registrada.');
    }

    const relacion = await this.relacionRepo.save(
      this.relacionRepo.create({
        ...llave,
        observacion: dto.observacion?.trim() || null,
        alfrescoSyncPendiente: true,
        ...buildCreateAudit(user),
      }),
    );
    await this.sincronizarAsociacion(relacion, origen, destino);
    await this.registrar(user, 'CREAR_RELACION', origen, destino, tipo.codigo);

    relacion.tipo = tipo;
    return this.toItem(relacion, destino, true);
  }

  /** Reintenta una asociación que Alfresco rechazó. */
  async sincronizar(
    documentoId: string,
    relacionId: string,
    user: AuthenticatedUser,
  ): Promise<{ syncPendiente: boolean }> {
    const { relacion, origen, destino } = await this.findEditable(
      documentoId,
      relacionId,
      user,
    );
    relacion.actualizadoPor = buildUpdateAudit(user).actualizadoPor;
    await this.sincronizarAsociacion(relacion, origen, destino);
    return { syncPendiente: relacion.alfrescoSyncPendiente };
  }

  async remove(
    documentoId: string,
    relacionId: string,
    user: AuthenticatedUser,
  ): Promise<void> {
    const { relacion, origen, destino } = await this.findEditable(
      documentoId,
      relacionId,
      user,
    );

    // Varios tipos entre el mismo par comparten una sola asociación.
    const delPar = await this.relacionRepo.count({
      where: { origenId: origen.id, destinoId: destino.id },
    });
    // Primero Alfresco: si falla, la relación se conserva y se puede repetir.
    if (delPar <= 1) {
      await this.asociaciones.eliminar(
        origen.alfrescoNodeId,
        destino.alfrescoNodeId,
        ASOCIACION,
      );
    }
    await this.relacionRepo.delete(relacion.id);
    await this.registrar(
      user,
      'ELIMINAR_RELACION',
      origen,
      destino,
      relacion.tipo.codigo,
    );
  }

  private async findEditable(
    documentoId: string,
    relacionId: string,
    user: AuthenticatedUser,
  ) {
    const relacion = await this.relacionRepo.findOne({
      where: { id: relacionId },
      relations: { tipo: true },
    });
    if (
      !relacion ||
      ![relacion.origenId, relacion.destinoId].includes(documentoId)
    ) {
      throw new NotFoundException('No se encontró la relación del documento.');
    }
    const origen = await this.accessService.findOne(relacion.origenId, user);
    await this.accessService.assertPuedeEditar(origen, user);
    const destino = await this.accessService.findOne(relacion.destinoId, user);
    return { relacion, origen, destino };
  }

  private async findVisible(
    id: string,
    user: AuthenticatedUser,
  ): Promise<Documento | null> {
    try {
      return await this.accessService.findOne(id, user);
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof NotFoundException
      ) {
        return null;
      }
      throw error;
    }
  }

  private async sincronizarAsociacion(
    relacion: DocumentoRelacion,
    origen: Documento,
    destino: Documento,
  ): Promise<void> {
    let pendiente = false;
    try {
      // Alfresco exige el aspecto en el origen antes de asociar.
      const nodo = await this.alfrescoService.getNode(origen.alfrescoNodeId);
      const aspectos = nodo.aspectNames ?? [];
      if (!aspectos.includes(ASPECTO_ORIGEN)) {
        await this.alfrescoService.updateNode(origen.alfrescoNodeId, {
          aspectNames: [...aspectos, ASPECTO_ORIGEN],
        });
      }
      await this.asociaciones.crear(
        origen.alfrescoNodeId,
        destino.alfrescoNodeId,
        ASOCIACION,
      );
    } catch (error) {
      pendiente = true;
      this.logger.warn(
        `No se pudo asociar en Alfresco ${origen.alfrescoNodeId} → ${destino.alfrescoNodeId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
    relacion.alfrescoSyncPendiente = pendiente;
    await this.relacionRepo.update(relacion.id, {
      alfrescoSyncPendiente: pendiente,
      actualizadoPor: relacion.actualizadoPor,
    });
  }

  private toItem(
    relacion: DocumentoRelacion,
    otro: Documento,
    saliente: boolean,
  ): DocumentoRelacionItem {
    return {
      id: relacion.id,
      sentido: saliente ? 'SALIENTE' : 'ENTRANTE',
      etiqueta: saliente ? relacion.tipo.nombre : relacion.tipo.nombreInverso,
      observacion: relacion.observacion,
      syncPendiente: relacion.alfrescoSyncPendiente,
      creadoPor: relacion.creadoPor,
      createdAt: relacion.createdAt,
      documento: {
        id: otro.id,
        titulo: otro.titulo,
        codigo: otro.codigo,
        revision: otro.revision,
        estado: otro.estado,
        alfrescoNodeId: otro.alfrescoNodeId,
        nombreArchivo: otro.nombreArchivo,
        mimeType: otro.mimeType,
      },
    };
  }

  private async registrar(
    user: AuthenticatedUser,
    accion: string,
    origen: Documento,
    destino: Documento,
    tipo: string,
  ): Promise<void> {
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion,
      recursoTipo: 'DOCUMENTO',
      recursoId: origen.id,
      detalle: { destinoId: destino.id, tipo },
    });
  }
}
