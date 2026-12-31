import type { Logger } from '@nestjs/common';
import type { AlfrescoNode, AlfrescoService } from '../../../integrations/alfresco';
import { separarTerminos } from './busqueda-terminos';
import { extractVersionLabel } from './documentos.helpers';

/**
 * Bibliotecas de todos los sitios: deja fuera las plantillas y la configuración
 * que Alfresco guarda en el mismo repositorio.
 */
const BIBLIOTECAS_DE_SITIOS =
  "PATH:'/app:company_home/st:sites/*/cm:documentLibrary//*'";
const POR_PAGINA = 250;
/** Los filtros de la ficha se aplican sobre estas coincidencias. */
const MAXIMO_COINCIDENCIAS = 1000;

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

export interface ResultadoTextoCompleto {
  usedFullText: boolean;
  /** Alfresco no respondió, o no del todo: faltan coincidencias. */
  fullTextFallo: boolean;
  /** Hay más coincidencias que las que se piden a Alfresco. */
  fullTextTruncado: boolean;
  alfrescoMatches: CoincidenciaAlfresco[];
}

/** Alfresco los guarda como contenido, pero no son documentos. */
const TIPOS_INTERNOS = new Set(['fm:post', 'cm:thumbnail']);

/** Sin texto, lista todos los archivos del alcance. */
export async function buscarTextoCompleto(
  deps: { alfrescoService: AlfrescoService; logger: Logger },
  cleanQuery: string,
  isAdmin: boolean,
  sitios: { documentLibraryId?: string | null }[],
  /** Con punto y en minúsculas; ninguna = cualquiera. */
  extensiones: string[] = [],
): Promise<ResultadoTextoCompleto> {
  const resultado: ResultadoTextoCompleto = {
    usedFullText: false,
    fullTextFallo: false,
    fullTextTruncado: false,
    alfrescoMatches: [],
  };
  const query = construirAfts(cleanQuery, isAdmin, sitios, extensiones);
  if (!query) return resultado;

  const nodos = new Map<string, AlfrescoNode>();
  try {
    for (let skip = 0; skip < MAXIMO_COINCIDENCIAS; skip += POR_PAGINA) {
      const { items, pagination } = await deps.alfrescoService.searchNodes({
        query,
        skipCount: skip,
        maxItems: POR_PAGINA,
        // Sin texto no hay relevancia: si no entran todos, los más recientes.
        orden: cleanQuery
          ? undefined
          : { campo: 'cm:modified', ascendente: false },
      });
      resultado.usedFullText = true;
      for (const nodo of items) nodos.set(nodo.id, nodo);
      resultado.fullTextTruncado = Boolean(pagination?.hasMoreItems);
      if (!resultado.fullTextTruncado || items.length === 0) break;
    }
  } catch (error) {
    // Lo que ya llegó se conserva.
    resultado.fullTextFallo = true;
    deps.logger.warn(
      `Búsqueda AFTS en Alfresco falló, resultados parciales: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }

  resultado.alfrescoMatches = [...nodos.values()]
    .filter(
      (node) =>
        node.isFile &&
        !TIPOS_INTERNOS.has(node.nodeType) &&
        (!extensiones.length ||
          extensiones.some((e) => node.name.toLowerCase().endsWith(e))),
    )
    .map((node) => aCoincidencia(deps.alfrescoService, node));
  return resultado;
}

/** Una cláusula AFTS por término; deben cumplirse todas. */
export function clausulasDeTexto(texto: string): string[] {
  return separarTerminos(texto)
    .map((t) => t.replace(/['\\]/g, ' ').trim())
    .filter(Boolean)
    .map((t) => `(TEXT:'${t}' OR @cm\\:name:'*${t}*' OR @cm\\:title:'*${t}*')`);
}

/** Consulta AFTS, o null si no hay dónde buscar. */
function construirAfts(
  texto: string,
  isAdmin: boolean,
  sitios: { documentLibraryId?: string | null }[],
  extensiones: string[],
): string | null {
  const terminos = clausulasDeTexto(texto);
  const bibliotecas = sitios
    .map((s) => s.documentLibraryId)
    .filter((id): id is string => Boolean(id));
  if (!isAdmin && !bibliotecas.length) return null;

  const clausulas = [
    "TYPE:'cm:content'",
    ...terminos,
  ];
  if (extensiones.length) {
    const formatos = extensiones.map((e) => `@cm\\:name:'*${e}'`);
    clausulas.push(`(${formatos.join(' OR ')})`);
  }
  const alcance = isAdmin
    ? BIBLIOTECAS_DE_SITIOS
    : bibliotecas
        .map((id) => `ANCESTOR:'workspace://SpacesStore/${id}'`)
        .join(' OR ');
  return [...clausulas, `(${alcance})`].join(' AND ');
}

function aCoincidencia(
  alfrescoService: AlfrescoService,
  node: AlfrescoNode,
): CoincidenciaAlfresco {
  const path = node.path?.name ? `${node.path.name}/${node.name}` : node.name;
  return {
    id: node.id,
    name: node.name,
    mimeType: node.content?.mimeType || 'application/octet-stream',
    tamanoBytes: node.content?.sizeInBytes ?? 0,
    path,
    modifiedAt: node.modifiedAt ?? null,
    versionLabel: extractVersionLabel(node.properties),
    shareUrl: alfrescoService.buildShareDocumentUrl(
      node.id,
      alfrescoService.extractSiteIdFromPath(path),
    ),
  };
}
