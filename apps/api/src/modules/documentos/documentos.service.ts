import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildPaginatedResponse,
  buildUpdateAudit,
  type PaginatedResponse,
} from '../../common';
import {
  AlfrescoService,
  type AlfrescoVersionList,
  type DownloadedContent,
  type UploadedFilePayload,
} from '../../integrations/alfresco';
import type { AuthenticatedUser } from '../auth';
import { ExpedientesService } from '../expedientes';
import type {
  CreateDocumentoDto,
  ListDocumentosQueryDto,
  UpdateDocumentoDto,
  UploadNewVersionDto,
} from './dto/documento.dto';
import { Documento, DocumentoEstado } from './entities/documento.entity';

export interface FolderDocumentItem {
  alfrescoNodeId: string;
  nombreArchivo: string;
  mimeType: string;
  tamanoBytes: number;
  alfrescoPath: string | null;
  modifiedAt: string | null;
  modifiedBy: string | null;
  createdByAlfresco: string | null;
  versionLabel: string;
  shareUrl: string;
  hasFicha: boolean;
  documento: Documento | null;
}

export interface FolderDocumentsResponse {
  folderId: string;
  siteId: string | null;
  items: FolderDocumentItem[];
  total: number;
}

@Injectable()
export class DocumentosService {
  private readonly logger = new Logger(DocumentosService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly expedientesService: ExpedientesService,
    private readonly alfrescoService: AlfrescoService,
  ) {}

  async create(
    file: UploadedFilePayload,
    dto: CreateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const codigo = dto.codigo?.trim() || null;

    if (codigo) {
      const existing = await this.documentoRepo.findOne({ where: { codigo } });
      if (existing) {
        throw new ConflictException(
          `Ya existe un documento registrado con el código "${codigo}".`,
        );
      }
    }

    let targetParentId = dto.parentFolderId;
    let targetRelativePath = dto.relativePath;

    if (dto.expedienteId) {
      const expediente = await this.expedientesService.findOne(
        dto.expedienteId,
        user,
      );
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
    });

    const alfrescoPath = uploadedNode.path?.name
      ? `${uploadedNode.path.name}/${uploadedNode.name}`
      : uploadedNode.name;

    const versionLabel = this.extractVersionLabel(uploadedNode.properties);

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
      ...buildCreateAudit(user),
    });

    try {
      return await this.documentoRepo.save(entity);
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

  async listByFolder(
    folderId: string,
    siteId?: string,
    user?: AuthenticatedUser,
  ): Promise<FolderDocumentsResponse> {
    if (user) {
      await this.alfrescoService.assertUserNodePermission(
        folderId,
        user,
        'read',
        { siteId },
      );
    }

    const children = await this.alfrescoService.listChildren(folderId, {
      where: '(isFile=true)',
      maxItems: 200,
    });

    const nodeIds = children.items.map((item) => item.id);
    const docs =
      nodeIds.length > 0
        ? await this.documentoRepo.find({
            where: { alfrescoNodeId: In(nodeIds) },
            relations: { expediente: true },
          })
        : [];

    const docsByNodeId = new Map<string, Documento>(
      docs.map((doc) => [doc.alfrescoNodeId, doc]),
    );

    const resolvedSiteId =
      siteId?.trim() ||
      this.alfrescoService.extractSiteIdFromPath(
        children.items[0]?.path?.name,
      );

    const items: FolderDocumentItem[] = children.items.map((node) => {
      const doc = docsByNodeId.get(node.id) ?? null;
      const nodePath = node.path?.name
        ? `${node.path.name}/${node.name}`
        : node.name;
      const itemSiteId =
        resolvedSiteId || this.alfrescoService.extractSiteIdFromPath(nodePath);

      return {
        alfrescoNodeId: node.id,
        nombreArchivo: doc?.nombreArchivo ?? node.name,
        mimeType:
          doc?.mimeType ??
          node.content?.mimeType ??
          'application/octet-stream',
        tamanoBytes: doc?.tamanoBytes ?? node.content?.sizeInBytes ?? 0,
        alfrescoPath: doc?.alfrescoPath ?? nodePath,
        modifiedAt: node.modifiedAt ?? doc?.updatedAt?.toISOString() ?? null,
        modifiedBy:
          node.modifiedByUser?.displayName ?? node.modifiedByUser?.id ?? null,
        createdByAlfresco:
          node.createdByUser?.displayName ?? node.createdByUser?.id ?? null,
        versionLabel:
          doc?.versionLabel ?? this.extractVersionLabel(node.properties),
        shareUrl: this.alfrescoService.buildShareDocumentUrl(
          node.id,
          itemSiteId,
        ),
        hasFicha: Boolean(doc),
        documento: doc,
      };
    });

    return {
      folderId,
      siteId: resolvedSiteId,
      items,
      total: items.length,
    };
  }

  async findOne(id: string, user?: AuthenticatedUser): Promise<Documento> {
    const documento = await this.documentoRepo.findOne({
      where: { id },
      relations: { expediente: true },
    });

    if (!documento) {
      throw new NotFoundException(`No se encontró el documento con ID "${id}".`);
    }

    if (user) {
      await this.alfrescoService.assertUserNodePermission(
        documento.alfrescoNodeId,
        user,
        'read',
        { ownerUsername: documento.creadoPor },
      );
    }

    return documento;
  }

  async download(
    id: string,
    attachment = true,
    user?: AuthenticatedUser,
  ): Promise<DownloadedContent & { fileName: string }> {
    const documento = await this.findOne(id, user);
    const content = await this.alfrescoService.downloadContent(
      documento.alfrescoNodeId,
      attachment,
    );

    return {
      ...content,
      fileName: content.fileName || documento.nombreArchivo,
    };
  }

  async update(
    id: string,
    dto: UpdateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.findOne(id);
    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );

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
      documento.tipoDocumental = dto.tipoDocumental.trim();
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

    Object.assign(documento, buildUpdateAudit(user));

    return this.documentoRepo.save(documento);
  }

  async uploadNewVersion(
    id: string,
    file: UploadedFilePayload,
    dto: UploadNewVersionDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.findOne(id);
    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );

    const updatedNode = await this.alfrescoService.updateContent(
      documento.alfrescoNodeId,
      file.buffer,
      {
        mimeType: file.mimetype,
        majorVersion: dto.majorVersion ?? false,
        comment: dto.comment?.trim(),
        name: dto.nombreArchivo?.trim(),
      },
    );

    documento.nombreArchivo = updatedNode.name;
    documento.mimeType =
      updatedNode.content?.mimeType ||
      file.mimetype ||
      documento.mimeType;
    documento.tamanoBytes = updatedNode.content?.sizeInBytes ?? file.size;
    documento.versionLabel = this.extractVersionLabel(
      updatedNode.properties,
      documento.versionLabel,
    );
    if (updatedNode.path?.name) {
      documento.alfrescoPath = `${updatedNode.path.name}/${updatedNode.name}`;
    }
    Object.assign(documento, buildUpdateAudit(user));

    return this.documentoRepo.save(documento);
  }

  async listVersions(
    id: string,
    user?: AuthenticatedUser,
  ): Promise<AlfrescoVersionList> {
    const documento = await this.findOne(id, user);
    return this.alfrescoService.listVersions(documento.alfrescoNodeId);
  }

  async remove(
    id: string,
    permanent = false,
    user?: AuthenticatedUser,
  ): Promise<void> {
    const documento = await this.findOne(id);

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
  }

  private extractVersionLabel(
    properties?: Record<string, unknown>,
    fallback = '1.0',
  ): string {
    const raw = properties?.['cm:versionLabel'];
    return typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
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
