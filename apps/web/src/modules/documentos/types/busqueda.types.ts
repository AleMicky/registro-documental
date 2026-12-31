import type { Documento } from "./documento.types";

export type OrdenBusqueda = "relevancia" | "recientes" | "antiguos" | "titulo";

export interface BuscarDocumentosParams {
  q?: string;
  /** Identificador del sitio de Alfresco. */
  sitio?: string;
  /** Una o varias separadas por comas: "PDF" o "PDF,DOCX". */
  extension?: string;
  /** JSON con un valor, o una lista de ellos, por clave del catálogo. */
  metadatos?: string;
  orden?: OrdenBusqueda;
  page?: number;
  limit?: number;
}

/** Documentos con ficha por valor; los valores van en mayúsculas. */
export interface ConteosBusqueda {
  sitio: Record<string, number>;
  extension: Record<string, number>;
  metadatos: Record<string, Record<string, number>>;
}

export interface SitioBusqueda {
  id: string;
  titulo: string;
  /** Metadatos que pide el formulario en ese sitio. */
  campos: string[];
}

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
  source: "fulltext" | "metadata";
}

/** Tramo de texto; `resaltado` marca lo que coincide. */
export interface SegmentoTexto {
  texto: string;
  resaltado: boolean;
}

/** Por nodo de Alfresco; solo los que coinciden en su contenido. */
export type FragmentosBusqueda = Record<string, SegmentoTexto[]>;

export interface SearchDocumentosResponse {
  query: string;
  /** Palabras y frases que se exigieron. */
  terminos: string[];
  usedFullText: boolean;
  items: SearchDocumentItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  /** No se pudo buscar (o no del todo) dentro de los archivos. */
  fullTextFallo: boolean;
  /** Hay más coincidencias de texto completo que las que trae Alfresco. */
  fullTextTruncado: boolean;
}
