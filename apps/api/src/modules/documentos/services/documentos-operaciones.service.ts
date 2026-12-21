import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { buildCreateAudit, buildUpdateAudit } from '../../../common';
import { AlfrescoService } from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import { CatalogosService, CorrelativoEntidad } from '../../catalogos';
import { ExpedienteEstado, ExpedientesService } from '../../expedientes';
import type {
  CatalogarDocumentoDto,
  MoveDocumentoDto,
} from '../dto/catalogar-documento.dto';
import { Documento, DocumentoEstado } from '../entities/documento.entity';
import type {
  FolderDocumentItem,
  FolderDocumentsResponse,
} from '../types/documentos.types';
import { extractVersionLabel } from '../utils/documentos.helpers';
import { DocumentosAccessService } from './documentos-access.service';

@Injectable()
export class DocumentosOperacionesService {
  private readonly logger = new Logger(DocumentosOperacionesService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly expedientesService: ExpedientesService,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly catalogosService?: CatalogosService,
  ) {}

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
          doc?.versionLabel ?? extractVersionLabel(node.properties),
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
      versionLabel: extractVersionLabel(node.properties),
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
    const documento = await this.accessService.findOne(id, user);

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
}
