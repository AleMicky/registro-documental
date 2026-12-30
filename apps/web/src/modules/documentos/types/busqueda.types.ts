import type { Documento } from "./documento.types";

export interface BuscarDocumentosParams {
  q?: string;
  /** Con o sin punto: "PDF" o ".pdf". */
  extension?: string;
  /** JSON con filtros por clave del catálogo de metadatos. */
  metadatos?: string;
  page?: number;
  limit?: number;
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

export interface SearchDocumentosResponse {
  query: string;
  usedFullText: boolean;
  items: SearchDocumentItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  /** Hay más coincidencias de texto completo que las que trae Alfresco. */
  fullTextTruncado: boolean;
}
