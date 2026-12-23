import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { Documento } from '../entities/documento.entity';
import type { DocumentosAccessService } from '../services/documentos-access.service';
import type { SearchDocumentItem } from '../types/documentos.types';
import type { CoincidenciaAlfresco } from './busqueda-fulltext';

export function combinarResultados(
  deps: {
    alfrescoService: AlfrescoService;
    accessService: DocumentosAccessService;
  },
  {
    alfrescoMatches,
    dbDocs,
    hasMetadataFilters,
    restringidos,
    user,
  }: {
    alfrescoMatches: CoincidenciaAlfresco[];
    dbDocs: Documento[];
    hasMetadataFilters: boolean;
    restringidos: string[];
    user: AuthenticatedUser;
  },
): SearchDocumentItem[] {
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
      doc.confidencialidad &&
      restringidos.includes(doc.confidencialidad) &&
      !deps.accessService.canReadReservada(user, doc.creadoPor)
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
    const siteId = deps.alfrescoService.extractSiteIdFromPath(doc.alfrescoPath);
    results.push({
      alfrescoNodeId: doc.alfrescoNodeId,
      nombreArchivo: doc.nombreArchivo,
      mimeType: doc.mimeType,
      tamanoBytes: doc.tamanoBytes,
      alfrescoPath: doc.alfrescoPath,
      modifiedAt: doc.updatedAt?.toISOString() ?? null,
      versionLabel: doc.versionLabel,
      shareUrl: deps.alfrescoService.buildShareDocumentUrl(
        doc.alfrescoNodeId,
        siteId,
      ),
      hasFicha: true,
      documento: doc,
      source: 'metadata',
    });
  }

  return results;
}
