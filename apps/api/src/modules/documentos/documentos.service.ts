import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
import { AuditoriaService } from '../auditoria';
import type { AuthenticatedUser } from '../auth';
import { CatalogosService, CorrelativoEntidad } from '../catalogos';
import { ExpedienteEstado, ExpedientesService } from '../expedientes';
import type {
  BuscarDocumentosQueryDto,
  CatalogarDocumentoDto,
  CreateDocumentoDto,
  ListDocumentosQueryDto,
  MoveDocumentoDto,
  UpdateDocumentoDto,
  UploadNewVersionDto,
} from './dto/documento.dto';
import {
  Documento,
  DocumentoConfidencialidad,
  DocumentoEstado,
} from './entities/documento.entity';

export interface SearchDocumentItem {
  alfrescoNodeId: string;
  nombreArchivo: string;
  mimeType: string;
  tamanoBytes: number;
  alfrescoPath: string | null;
  modifiedAt: string | null;
  versionLabel: string;
  shareUrl: string;
  hasFicha: boolean;
  documento: Documento | null;
  source: 'fulltext' | 'metadata';
}

export interface SearchDocumentosResponse {
  query: string;
  usedFullText: boolean;
  items: SearchDocumentItem[];
  total: number;
}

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
  private readonly reservadaRoles: Set<string>;

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly expedientesService: ExpedientesService,
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly configService?: ConfigService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly catalogosService?: CatalogosService,
  ) {
    const rawRoles =
      this.configService?.get<string>(
        'CONFIDENCIALIDAD_RESERVADA_ROLES',
        'registro_admin,registro_reservado',
      ) ?? 'registro_admin,registro_reservado';
    this.reservadaRoles = new Set(
      rawRoles
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean),
    );
  }

  private canReadReservada(
    user: AuthenticatedUser,
    ownerUsername?: string | null,
  ): boolean {
    if (this.alfrescoService.isAppAdmin(user)) return true;
    if (
      ownerUsername &&
      ownerUsername.trim().toLowerCase() === user.username.trim().toLowerCase()
    ) {
      return true;
    }
    return (user.roles ?? []).some((role) => this.reservadaRoles.has(role));
  }

  private assertConfidencialidadAccess(
    documento: Documento,
    user: AuthenticatedUser,
  ): void {
    if (
      documento.confidencialidad === DocumentoConfidencialidad.RESERVADA &&
      !this.canReadReservada(user, documento.creadoPor)
    ) {
      throw new ForbiddenException(
        'Este documento tiene clasificación RESERVADA y requiere permisos especiales para su consulta.',
      );
    }
  }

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
        area: dto.area,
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

      if (!this.canReadReservada(user)) {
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
      this.assertConfidencialidadAccess(documento, user);
      await this.alfrescoService.assertUserNodePermission(
        documento.alfrescoNodeId,
        user,
        'read',
        { ownerUsername: documento.creadoPor },
      );
    }

    return documento;
  }

  async catalogar(
    dto: CatalogarDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const cleanNodeId = dto.alfrescoNodeId.trim();
    const existingByNode = await this.documentoRepo.findOne({
      where: { alfrescoNodeId: cleanNodeId },
    });
    if (existingByNode) {
      throw new ConflictException(
        'Este archivo de Alfresco ya cuenta con una ficha documental registrada.',
      );
    }

    let codigo = dto.codigo?.trim() || null;
    if (codigo) {
      const existingByCode = await this.documentoRepo.findOne({
        where: { codigo },
      });
      if (existingByCode) {
        throw new ConflictException(
          `Ya existe un documento registrado con el código "${codigo}".`,
        );
      }
    }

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
          `No se pueden asociar documentos a un expediente en estado ${expediente.estado}.`,
        );
      }
    }

    await this.alfrescoService.assertUserNodePermission(
      cleanNodeId,
      user,
      'edit',
    );
    const node = await this.alfrescoService.getNode(cleanNodeId);
    if (node.isFolder) {
      throw new BadRequestException(
        'Solo se pueden catalogar archivos, no carpetas.',
      );
    }

    const normalizedMetadatos = this.catalogosService
      ? await this.catalogosService.validarYNormalizarMetadatos(
          dto.tipoDocumental,
          dto.metadatos,
        )
      : (dto.metadatos ?? {});

    if (this.catalogosService) {
      const resolved = await this.catalogosService.resolverCodigoParaCreacion({
        entidad: CorrelativoEntidad.DOCUMENTO,
        codigoManual: codigo,
        tipoDocumental: dto.tipoDocumental,
        area: dto.area,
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

    await this.alfrescoService
      .updateNode(cleanNodeId, {
        title: dto.titulo.trim(),
        description: dto.descripcion?.trim(),
        properties: { 'cm:author': user.username },
      })
      .catch((err) => {
        this.logger.warn(
          `No se pudieron actualizar metadatos en Alfresco al catalogar ${cleanNodeId}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      });

    const alfrescoPath = node.path?.name
      ? `${node.path.name}/${node.name}`
      : node.name;

    const entity = this.documentoRepo.create({
      expedienteId: dto.expedienteId ?? null,
      codigo,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      tipoDocumental: dto.tipoDocumental?.trim() ?? null,
      area: dto.area?.trim() ?? null,
      confidencialidad: dto.confidencialidad ?? null,
      nombreArchivo: node.name,
      mimeType: node.content?.mimeType || 'application/octet-stream',
      tamanoBytes: node.content?.sizeInBytes ?? 0,
      alfrescoNodeId: node.id,
      alfrescoPath,
      versionLabel: this.extractVersionLabel(node.properties),
      estado: DocumentoEstado.ACTIVO,
      metadatos: normalizedMetadatos,
      ...buildCreateAudit(user),
    });

    const saved = await this.documentoRepo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_CATALOGADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: { alfrescoNodeId: saved.alfrescoNodeId },
    });
    return saved;
  }

  async mover(
    id: string,
    dto: MoveDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.findOne(id, user);

    if (
      (documento.estado === DocumentoEstado.ANULADO ||
        documento.estado === DocumentoEstado.ARCHIVADO) &&
      !this.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        `No se puede mover un documento en estado ${documento.estado}.`,
      );
    }

    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );

    let targetFolderId = dto.targetFolderId?.trim();
    let nextExpedienteId: string | null = documento.expedienteId;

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
          `No se pueden mover documentos hacia un expediente en estado ${expediente.estado}.`,
        );
      }
      if (!expediente.alfrescoFolderId) {
        throw new BadRequestException(
          'El expediente destino no tiene una carpeta asociada en Alfresco.',
        );
      }
      targetFolderId = expediente.alfrescoFolderId;
      nextExpedienteId = expediente.id;
    } else if (targetFolderId) {
      nextExpedienteId = null;
    } else {
      throw new BadRequestException(
        'Debe indicar un expediente destino o una carpeta destino en Alfresco.',
      );
    }

    await this.alfrescoService.assertUserNodePermission(
      targetFolderId,
      user,
      'create',
    );

    const movedNode = await this.alfrescoService.moveNode(
      documento.alfrescoNodeId,
      targetFolderId,
    );

    documento.expedienteId = nextExpedienteId;
    documento.nombreArchivo = movedNode.name || documento.nombreArchivo;
    if (movedNode.path?.name) {
      documento.alfrescoPath = `${movedNode.path.name}/${movedNode.name}`;
    }
    Object.assign(documento, buildUpdateAudit(user));

    const saved = await this.documentoRepo.save(documento);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_MOVIDO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: {
        expedienteId: saved.expedienteId,
        alfrescoPath: saved.alfrescoPath,
      },
    });
    return saved;
  }

  async buscar(
    query: BuscarDocumentosQueryDto,
    user: AuthenticatedUser,
  ): Promise<SearchDocumentosResponse> {
    const cleanQuery = query.q?.trim() ?? '';
    const isAdmin = this.alfrescoService.isAppAdmin(user);
    const allowReservada = this.canReadReservada(user);

    const userSites = isAdmin
      ? []
      : await this.alfrescoService
          .listUserSites(user.username)
          .catch(() => []);

    let usedFullText = false;
    let alfrescoMatches: Array<{
      id: string;
      name: string;
      mimeType: string;
      tamanoBytes: number;
      path: string | null;
      modifiedAt: string | null;
      versionLabel: string;
      shareUrl: string;
    }> = [];

    if (cleanQuery) {
      const escaped = cleanQuery.replace(/['\\]/g, ' ').trim();
      if (escaped) {
        const docLibIds = userSites
          .map((s) => s.documentLibraryId)
          .filter((id): id is string => Boolean(id));

        if (isAdmin || docLibIds.length > 0) {
          let afts = `TYPE:'cm:content' AND (TEXT:'${escaped}' OR @cm\\:name:'*${escaped}*' OR @cm\\:title:'*${escaped}*')`;
          if (!isAdmin && docLibIds.length > 0) {
            const scopeClause = docLibIds
              .map((id) => `ANCESTOR:'workspace://SpacesStore/${id}'`)
              .join(' OR ');
            afts = `(${afts}) AND (${scopeClause})`;
          }

          try {
            const searchRes = await this.alfrescoService.searchNodes({
              query: afts,
              maxItems: 50,
            });
            usedFullText = true;
            alfrescoMatches = searchRes.items
              .filter((node) => node.isFile)
              .map((node) => {
                const fullPath = node.path?.name
                  ? `${node.path.name}/${node.name}`
                  : node.name;
                const siteId = this.alfrescoService.extractSiteIdFromPath(fullPath);
                return {
                  id: node.id,
                  name: node.name,
                  mimeType: node.content?.mimeType || 'application/octet-stream',
                  tamanoBytes: node.content?.sizeInBytes ?? 0,
                  path: fullPath,
                  modifiedAt: node.modifiedAt ?? null,
                  versionLabel: this.extractVersionLabel(node.properties),
                  shareUrl: this.alfrescoService.buildShareDocumentUrl(
                    node.id,
                    siteId,
                  ),
                };
              });
          } catch (error) {
            this.logger.warn(
              `Búsqueda AFTS en Alfresco falló, usando solo PostgreSQL: ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
          }
        }
      }
    }

    const qb = this.documentoRepo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.expediente', 'expediente')
      .orderBy('documento.updatedAt', 'DESC')
      .take(100);

    if (!isAdmin) {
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
          { currentUsername: user.username, ...sitePathParams },
        );
      } else {
        qb.andWhere('documento.creadoPor = :currentUsername', {
          currentUsername: user.username,
        });
      }

      if (!allowReservada) {
        qb.andWhere(
          '(documento.confidencialidad IS NULL OR documento.confidencialidad <> :reservada OR documento.creadoPor = :currentUsername)',
          {
            reservada: DocumentoConfidencialidad.RESERVADA,
            currentUsername: user.username,
          },
        );
      }
    }

    if (query.area?.trim()) {
      qb.andWhere('documento.area ILIKE :area', {
        area: `%${query.area.trim()}%`,
      });
    }
    if (query.tipoDocumental?.trim()) {
      qb.andWhere('documento.tipoDocumental = :tipoDocumental', {
        tipoDocumental: query.tipoDocumental.trim(),
      });
    }
    if (query.confidencialidad) {
      qb.andWhere('documento.confidencialidad = :confidencialidad', {
        confidencialidad: query.confidencialidad,
      });
    }
    if (query.estado) {
      qb.andWhere('documento.estado = :estado', { estado: query.estado });
    }
    if (query.expedienteId) {
      qb.andWhere('documento.expedienteId = :expedienteId', {
        expedienteId: query.expedienteId,
      });
    }

    const metaFilters = this.parseMetaFilters(query.meta);
    metaFilters.forEach(([key, val], index) => {
      const keyParam = `metaKey${index}`;
      const valParam = `metaVal${index}`;
      if (val === 'true' || val === 'false') {
        qb.andWhere(`documento.metadatos ->> :${keyParam} = :${valParam}`, {
          [keyParam]: key,
          [valParam]: val,
        });
      } else {
        qb.andWhere(
          `documento.metadatos ->> :${keyParam} ILIKE :${valParam}`,
          {
            [keyParam]: key,
            [valParam]: `%${val}%`,
          },
        );
      }
    });

    const hasMetadataFilters = Boolean(
      query.area?.trim() ||
        query.tipoDocumental?.trim() ||
        query.confidencialidad ||
        query.estado ||
        query.expedienteId ||
        metaFilters.length > 0,
    );

    const matchedNodeIds = alfrescoMatches.map((m) => m.id);
    if (cleanQuery) {
      const term = `%${cleanQuery}%`;
      if (matchedNodeIds.length > 0) {
        qb.andWhere(
          '(documento.alfrescoNodeId IN (:...matchedNodeIds) OR documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.descripcion ILIKE :term OR documento.nombreArchivo ILIKE :term OR CAST(documento.metadatos AS TEXT) ILIKE :term)',
          { matchedNodeIds, term },
        );
      } else {
        qb.andWhere(
          '(documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.descripcion ILIKE :term OR documento.nombreArchivo ILIKE :term OR CAST(documento.metadatos AS TEXT) ILIKE :term)',
          { term },
        );
      }
    }

    const dbDocs = await qb.getMany();
    const docsByNodeId = new Map<string, Documento>(
      dbDocs.map((doc) => [doc.alfrescoNodeId, doc]),
    );

    const results: SearchDocumentItem[] = [];
    const seenNodeIds = new Set<string>();

    for (const match of alfrescoMatches) {
      const doc = docsByNodeId.get(match.id) ?? null;
      if (hasMetadataFilters && !doc) {
        continue;
      }
      if (
        doc &&
        doc.confidencialidad === DocumentoConfidencialidad.RESERVADA &&
        !this.canReadReservada(user, doc.creadoPor)
      ) {
        continue;
      }
      seenNodeIds.add(match.id);
      results.push({
        alfrescoNodeId: match.id,
        nombreArchivo: doc?.nombreArchivo ?? match.name,
        mimeType: doc?.mimeType ?? match.mimeType,
        tamanoBytes: doc?.tamanoBytes ?? match.tamanoBytes,
        alfrescoPath: doc?.alfrescoPath ?? match.path,
        modifiedAt: match.modifiedAt ?? doc?.updatedAt?.toISOString() ?? null,
        versionLabel: doc?.versionLabel ?? match.versionLabel,
        shareUrl: match.shareUrl,
        hasFicha: Boolean(doc),
        documento: doc,
        source: 'fulltext',
      });
    }

    for (const doc of dbDocs) {
      if (seenNodeIds.has(doc.alfrescoNodeId)) continue;
      const siteId = this.alfrescoService.extractSiteIdFromPath(
        doc.alfrescoPath,
      );
      results.push({
        alfrescoNodeId: doc.alfrescoNodeId,
        nombreArchivo: doc.nombreArchivo,
        mimeType: doc.mimeType,
        tamanoBytes: doc.tamanoBytes,
        alfrescoPath: doc.alfrescoPath,
        modifiedAt: doc.updatedAt?.toISOString() ?? null,
        versionLabel: doc.versionLabel,
        shareUrl: this.alfrescoService.buildShareDocumentUrl(
          doc.alfrescoNodeId,
          siteId,
        ),
        hasFicha: true,
        documento: doc,
        source: 'metadata',
      });
    }

    return {
      query: cleanQuery,
      usedFullText,
      items: results,
      total: results.length,
    };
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

    if (user) {
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: attachment ? 'DOCUMENTO_DESCARGADO' : 'DOCUMENTO_VISUALIZADO',
        recursoTipo: 'DOCUMENTO',
        recursoId: documento.id,
        recursoNombre: documento.titulo,
        detalle: { alfrescoNodeId: documento.alfrescoNodeId },
      });
    }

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
    this.assertConfidencialidadAccess(documento, user);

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
      detalle: { estado: saved.estado, confidencialidad: saved.confidencialidad },
    });
    return saved;
  }

  async uploadNewVersion(
    id: string,
    file: UploadedFilePayload,
    dto: UploadNewVersionDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.findOne(id);
    this.assertConfidencialidadAccess(documento, user);

    if (
      (documento.estado === DocumentoEstado.ANULADO ||
        documento.estado === DocumentoEstado.ARCHIVADO) &&
      !this.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        `No se pueden subir nuevas versiones a un documento en estado ${documento.estado}.`,
      );
    }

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

    const saved = await this.documentoRepo.save(documento);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_VERSIONADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: { versionLabel: saved.versionLabel, comment: dto.comment },
    });
    return saved;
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

  private parseMetaFilters(rawMeta?: string): Array<[string, string]> {
    if (!rawMeta?.trim()) return [];
    try {
      const parsed: unknown = JSON.parse(rawMeta);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return [];
      }
      const entries: Array<[string, string]> = [];
      for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
        if (!/^[a-z][a-z0-9_]*$/.test(key)) continue;
        if (
          typeof val !== 'string' &&
          typeof val !== 'number' &&
          typeof val !== 'boolean'
        ) {
          continue;
        }
        const cleanVal = String(val).trim();
        if (!cleanVal) continue;
        entries.push([key, cleanVal]);
      }
      return entries;
    } catch {
      return [];
    }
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
