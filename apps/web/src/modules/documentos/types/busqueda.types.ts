import type {
  Documento,
  DocumentoConfidencialidad,
  DocumentoEstado,
} from "./documento.types";

export interface BuscarDocumentosParams {
  q?: string;
  tipoDocumental?: string;
  confidencialidad?: DocumentoConfidencialidad;
  estado?: DocumentoEstado;
  expedienteId?: string;
  meta?: string;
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
}
