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
} from '../../../common';
import {
  AlfrescoService,
  type UploadedFilePayload,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import { CatalogosService, CorrelativoEntidad } from '../../catalogos';
import { ExpedienteEstado, ExpedientesService } from '../../expedientes';
import type { CreateDocumentoDto } from '../dto/create-documento.dto';
import type { ListDocumentosQueryDto } from '../dto/list-documentos.dto';
import type { UpdateDocumentoDto } from '../dto/update-documento.dto';
import {
  Documento,
  DocumentoConfidencialidad,
  DocumentoEstado,
} from '../entities/documento.entity';
import { extractVersionLabel } from '../utils/documentos.helpers';
import { DocumentosAccessService } from './documentos-access.service';

@Injectable()
export class DocumentosService {
  private readonly logger = new Logger(DocumentosService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly expedientesService: ExpedientesService,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly catalogosService?: CatalogosService,
  ) {}

  async create(
    file: UploadedFilePayload,
    dto: CreateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    let codigo = dto.codigo?.trim() || null;

    if (codigo) {
      const existing = await this.documentoRepo.findOne({ where: { codigo } });
      if (existing) {
        throw new ConflictException(
          `Ya existe un documento registrado con el código "${codigo}".`,
        );
      }
    }

    const normalizedMetadatos = this.catalogosService
      ? await this.catalogosService.validarYNormalizarMetadatos(
          dto.tipoDocumental,
          dto.metadatos,
        )
      : (dto.metadatos ?? {});

    let targetParentId = dto.parentFolderId;
    let targetRelativePath = dto.relativePath;

    if (dto.expedienteId) {
      const expediente = await this.expedientesService.findOne(
        dto.expedienteId,
        user,
      );
      if (
        (expediente.estado === ExpedienteEstado.CERRADO ||
          expediente.estado === ExpedienteEstado.ARCHIVADO) &&
        !this.alfrescoService.isAppAdmin(user)
      ) {
        throw new ForbiddenException(
          `No se pueden cargar documentos en un expediente en estado ${expediente.estado}.`,
        );
      }
      if (!expediente.alfrescoFolderId) {
        throw new BadRequestException(
          'El expediente indicado no tiene una carpeta asociada en Alfresco.',
        );
      }
      await this.alfrescoService.assertUserNodePermission(
        expediente.alfrescoFolderId,
        user,
        'create',
        { ownerUsername: expediente.creadoPor },
      );
      targetParentId = expediente.alfrescoFolderId;
      targetRelativePath = undefined;
    } else if (targetParentId) {
      const permissions = await this.alfrescoService.checkUserFolderPermissions(
        targetParentId,
        user.username,
        undefined,
        user.roles,
      );
      if (!permissions.canUpload) {
        throw new ForbiddenException(permissions.reason);
      }
    } else if (!targetRelativePath) {
      const currentYear = new Date().getFullYear();
      targetRelativePath = `Documentos/${currentYear}`;
    }

    if (this.catalogosService) {
      const resolved = await this.catalogosService.resolverCodigoParaCreacion({
        entidad: CorrelativoEntidad.DOCUMENTO,
        codigoManual: codigo,
        tipoDocumental: dto.tipoDocumental,
      });
      codigo = resolved.codigo;
      if (codigo && resolved.emitido) {
        const dup = await this.documentoRepo.findOne({ where: { codigo } });
        if (dup) {
          throw new ConflictException(
            `El correlativo generado "${codigo}" ya existe. Ajuste el contador de la serie en Catálogos → Correlativos.`,
          );
        }
      }
    }

    const uploadedNode = await this.alfrescoService.uploadDocument({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      parentId: targetParentId,
      name: dto.nombreArchivo?.trim() || file.originalname,
      relativePath: targetRelativePath,
      title: dto.titulo.trim(),
      description: dto.descripcion?.trim(),
      autoRename: true,
      comment: dto.comment?.trim(),
      properties: {
        'cm:author': user.username,
      },
    });

    const alfrescoPath = uploadedNode.path?.name
      ? `${uploadedNode.path.name}/${uploadedNode.name}`
      : uploadedNode.name;

    const versionLabel = extractVersionLabel(uploadedNode.properties);

    const entity = this.documentoRepo.create({
      expedienteId: dto.expedienteId ?? null,
      codigo,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      tipoDocumental: dto.tipoDocumental?.trim() ?? null,
      area: dto.area?.trim() ?? null,
      confidencialidad: dto.confidencialidad ?? null,
      nombreArchivo: uploadedNode.name,
      mimeType:
        uploadedNode.content?.mimeType ||
        file.mimetype ||
        'application/octet-stream',
      tamanoBytes: uploadedNode.content?.sizeInBytes ?? file.size,
      alfrescoNodeId: uploadedNode.id,
      alfrescoPath,
      versionLabel,
      estado: DocumentoEstado.ACTIVO,
      metadatos: normalizedMetadatos,
      ...buildCreateAudit(user),
    });

    try {
      const saved = await this.documentoRepo.save(entity);
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'DOCUMENTO_CREADO',
        recursoTipo: 'DOCUMENTO',
        recursoId: saved.id,
        recursoNombre: saved.titulo,
        detalle: {
          alfrescoNodeId: saved.alfrescoNodeId,
          nombreArchivo: saved.nombreArchivo,
          confidencialidad: saved.confidencialidad,
        },
      });
      return saved;
    } catch (error) {
      await this.cleanupAlfrescoNode(uploadedNode.id);
      throw error;
    }
  }

  async findAll(
    query: ListDocumentosQueryDto,
    user?: AuthenticatedUser,
  ): Promise<PaginatedResponse<Documento>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.documentoRepo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.expediente', 'expediente')
      .orderBy('documento.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (user && !this.alfrescoService.isAppAdmin(user)) {
      const userSites = await this.alfrescoService
        .listUserSites(user.username)
        .catch(() => []);
      const sitePathClauses = userSites.map(
        (_, index) => `documento.alfrescoPath LIKE :sitePath${index}`,
      );
      const sitePathParams = Object.fromEntries(
        userSites.map((site, index) => [
          `sitePath${index}`,
          `%/Sites/${site.id}/%`,
        ]),
      );

      if (sitePathClauses.length > 0) {
        qb.andWhere(
          `(documento.creadoPor = :currentUsername OR ${sitePathClauses.join(' OR ')})`,
          {
            currentUsername: user.username,
            ...sitePathParams,
          },
        );
      } else {
        qb.andWhere('documento.creadoPor = :currentUsername', {
          currentUsername: user.username,
        });
      }

      if (!this.accessService.canReadReservada(user)) {
        qb.andWhere(
          '(documento.confidencialidad IS NULL OR documento.confidencialidad <> :reservada OR documento.creadoPor = :currentUsername)',
          {
            reservada: DocumentoConfidencialidad.RESERVADA,
            currentUsername: user.username,
          },
        );
      }
    }

    if (query.expedienteId) {
      qb.andWhere('documento.expedienteId = :expedienteId', {
        expedienteId: query.expedienteId,
      });
    }

    if (query.tipoDocumental) {
      qb.andWhere('documento.tipoDocumental = :tipoDocumental', {
        tipoDocumental: query.tipoDocumental,
      });
    }

    if (query.estado) {
      qb.andWhere('documento.estado = :estado', { estado: query.estado });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.nombreArchivo ILIKE :term)',
        { term },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResponse(data, total, page, limit);
  }

  findOne(id: string, user?: AuthenticatedUser): Promise<Documento> {
    return this.accessService.findOne(id, user);
  }

  async update(
    id: string,
    dto: UpdateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.accessService.findOne(id);
    this.accessService.assertConfidencialidadAccess(documento, user);

    if (
      (documento.estado === DocumentoEstado.ANULADO ||
        documento.estado === DocumentoEstado.ARCHIVADO) &&
      !this.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        `No se puede editar un documento en estado ${documento.estado}.`,
      );
    }

    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );

    const nextTipoDocumental =
      dto.tipoDocumental !== undefined
        ? dto.tipoDocumental.trim() || null
        : documento.tipoDocumental;

    let nextMetadatos = documento.metadatos ?? {};
    if (dto.metadatos !== undefined || dto.tipoDocumental !== undefined) {
      nextMetadatos = this.catalogosService
        ? await this.catalogosService.validarYNormalizarMetadatos(
            nextTipoDocumental,
            dto.metadatos,
            documento.metadatos ?? {},
          )
        : (dto.metadatos ?? documento.metadatos ?? {});
    }

    const needsAlfrescoSync =
      dto.nombreArchivo !== undefined ||
      dto.titulo !== undefined ||
      dto.descripcion !== undefined;

    if (needsAlfrescoSync) {
      const updatedNode = await this.alfrescoService.updateNode(
        documento.alfrescoNodeId,
        {
          name: dto.nombreArchivo?.trim(),
          title: dto.titulo?.trim(),
          description: dto.descripcion?.trim(),
        },
      );

      documento.nombreArchivo = updatedNode.name;
      if (updatedNode.path?.name) {
        documento.alfrescoPath = `${updatedNode.path.name}/${updatedNode.name}`;
      }
    }

    if (dto.titulo !== undefined) {
      documento.titulo = dto.titulo.trim();
    }
    if (dto.descripcion !== undefined) {
      documento.descripcion = dto.descripcion.trim();
    }
    if (dto.tipoDocumental !== undefined) {
      documento.tipoDocumental = nextTipoDocumental;
    }
    if (dto.area !== undefined) {
      documento.area = dto.area.trim() || null;
    }
    if (dto.confidencialidad !== undefined) {
      documento.confidencialidad = dto.confidencialidad;
    }
    if (dto.estado !== undefined) {
      documento.estado = dto.estado;
    }
    if (dto.metadatos !== undefined || dto.tipoDocumental !== undefined) {
      documento.metadatos = nextMetadatos;
    }

    Object.assign(documento, buildUpdateAudit(user));

    const saved = await this.documentoRepo.save(documento);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_ACTUALIZADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: {
        estado: saved.estado,
        confidencialidad: saved.confidencialidad,
      },
    });
    return saved;
  }

  async remove(
    id: string,
    permanent = false,
    user?: AuthenticatedUser,
  ): Promise<void> {
    const documento = await this.accessService.findOne(id);

    if (user) {
      try {
        await this.alfrescoService.assertUserNodePermission(
          documento.alfrescoNodeId,
          user,
          'delete',
          { ownerUsername: documento.creadoPor },
        );
      } catch (error) {
        const isOwnerOrAdmin =
          this.alfrescoService.isAppAdmin(user) ||
          documento.creadoPor?.toLowerCase() === user.username.toLowerCase();
        if (!(error instanceof NotFoundException && isOwnerOrAdmin)) {
          throw error;
        }
      }
    }

    try {
      await this.alfrescoService.deleteNode(
        documento.alfrescoNodeId,
        permanent,
      );
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }
      this.logger.warn(
        `El nodo ${documento.alfrescoNodeId} ya no existía en Alfresco al eliminar documento ${id}.`,
      );
    }

    await this.documentoRepo.remove(documento);
    if (user) {
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'DOCUMENTO_ELIMINADO',
        recursoTipo: 'DOCUMENTO',
        recursoId: documento.id,
        recursoNombre: documento.titulo,
        detalle: { alfrescoNodeId: documento.alfrescoNodeId, permanent },
      });
    }
  }

  private async cleanupAlfrescoNode(nodeId: string): Promise<void> {
    try {
      await this.alfrescoService.deleteNode(nodeId, true);
    } catch (cleanupError) {
      this.logger.warn(
        `No se pudo revertir el nodo ${nodeId} en Alfresco tras error de BD: ${
          cleanupError instanceof Error
            ? cleanupError.message
            : String(cleanupError)
        }`,
      );
    }
  }
}
