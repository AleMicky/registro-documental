import { In } from 'typeorm';
import type { AuthenticatedUser } from '../../../auth';
import { Documento } from '../../entities/documento.entity';
import type {
  FolderDocumentItem,
  FolderDocumentsResponse,
} from '../../types/documentos.types';
import { extractVersionLabel } from '../../utils/documentos.helpers';
import { DocumentosOperacionesBase } from './documentos-operaciones.base';

export class DocumentosListadoCarpeta extends DocumentosOperacionesBase {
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

    const ocultos = user
      ? await this.accessService.getNodosOcultos(
          children.items.map((item) => item.id),
          user,
        )
      : new Set<string>();
    const visibles = children.items.filter((item) => !ocultos.has(item.id));

    const nodeIds = visibles.map((item) => item.id);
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
      this.alfrescoService.extractSiteIdFromPath(children.items[0]?.path?.name);

    const items: FolderDocumentItem[] = visibles.map((node) => {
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
          doc?.mimeType ?? node.content?.mimeType ?? 'application/octet-stream',
        tamanoBytes: doc?.tamanoBytes ?? node.content?.sizeInBytes ?? 0,
        alfrescoPath: doc?.alfrescoPath ?? nodePath,
        modifiedAt: node.modifiedAt ?? doc?.updatedAt?.toISOString() ?? null,
        modifiedBy:
          node.modifiedByUser?.displayName ?? node.modifiedByUser?.id ?? null,
        createdByAlfresco:
          node.createdByUser?.displayName ?? node.createdByUser?.id ?? null,
        versionLabel: doc?.versionLabel ?? extractVersionLabel(node.properties),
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
      truncado: Boolean(children.pagination?.hasMoreItems),
    };
  }
}
