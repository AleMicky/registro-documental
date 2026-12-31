import type { Documento } from '../entities/documento.entity';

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

/** Tramo de texto plano; `resaltado` marca lo que coincide. */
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
  /** Alfresco tiene más coincidencias de texto completo que las devueltas. */
  fullTextTruncado: boolean;
}

/** Fichas por valor; los valores van en mayúsculas. */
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
  /** La carpeta tiene más archivos que los devueltos. */
  truncado: boolean;
}
