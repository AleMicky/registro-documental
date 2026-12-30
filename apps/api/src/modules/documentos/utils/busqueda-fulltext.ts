import type { Logger } from '@nestjs/common';
import type { AlfrescoService } from '../../../integrations/alfresco';
import { extractVersionLabel } from './documentos.helpers';

/**
 * Bibliotecas de todos los sitios: deja fuera las plantillas y la configuración
 * que Alfresco guarda en el mismo repositorio.
 */
const BIBLIOTECAS_DE_SITIOS =
  "PATH:'/app:company_home/st:sites/*/cm:documentLibrary//*'";

export interface CoincidenciaAlfresco {
  id: string;
  name: string;
  mimeType: string;
  tamanoBytes: number;
  path: string | null;
  modifiedAt: string | null;
  versionLabel: string;
  shareUrl: string;
}

export async function buscarTextoCompleto(
  deps: { alfrescoService: AlfrescoService; logger: Logger },
  cleanQuery: string,
  isAdmin: boolean,
  sitios: { documentLibraryId?: string | null }[],
  /** Con punto y en minúsculas; ninguna = cualquiera. */
  extensiones: string[] = [],
) {
  let usedFullText = false;
  // Alfresco solo aporta las primeras coincidencias; se avisa si hay más.
  let fullTextTruncado = false;
  let alfrescoMatches: CoincidenciaAlfresco[] = [];

  if (cleanQuery) {
    const escaped = cleanQuery.replace(/['\\]/g, ' ').trim();
    if (escaped) {
      const docLibIds = sitios
        .map((s) => s.documentLibraryId)
        .filter((id): id is string => Boolean(id));

      if (isAdmin || docLibIds.length > 0) {
        let afts = `TYPE:'cm:content' AND (TEXT:'${escaped}' OR @cm\\:name:'*${escaped}*' OR @cm\\:title:'*${escaped}*')`;
        if (extensiones.length) {
          const formatos = extensiones.map((e) => `@cm\\:name:'*${e}'`);
          afts = `(${afts}) AND (${formatos.join(' OR ')})`;
        }
        const scopeClause = isAdmin
          ? BIBLIOTECAS_DE_SITIOS
          : docLibIds
              .map((id) => `ANCESTOR:'workspace://SpacesStore/${id}'`)
              .join(' OR ');
        afts = `(${afts}) AND (${scopeClause})`;

        try {
          const searchRes = await deps.alfrescoService.searchNodes({
            query: afts,
            maxItems: 50,
          });
          usedFullText = true;
          fullTextTruncado = Boolean(searchRes.pagination?.hasMoreItems);
          alfrescoMatches = searchRes.items
            .filter(
              (node) =>
                node.isFile &&
                (!extensiones.length ||
                  extensiones.some((e) => node.name.toLowerCase().endsWith(e))),
            )
            .map((node) => {
              const fullPath = node.path?.name
                ? `${node.path.name}/${node.name}`
                : node.name;
              const siteId =
                deps.alfrescoService.extractSiteIdFromPath(fullPath);
              return {
                id: node.id,
                name: node.name,
                mimeType: node.content?.mimeType || 'application/octet-stream',
                tamanoBytes: node.content?.sizeInBytes ?? 0,
                path: fullPath,
                modifiedAt: node.modifiedAt ?? null,
                versionLabel: extractVersionLabel(node.properties),
                shareUrl: deps.alfrescoService.buildShareDocumentUrl(
                  node.id,
                  siteId,
                ),
              };
            });
        } catch (error) {
          deps.logger.warn(
            `Búsqueda AFTS en Alfresco falló, usando solo PostgreSQL: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }
    }
  }

  return { usedFullText, fullTextTruncado, alfrescoMatches };
}
