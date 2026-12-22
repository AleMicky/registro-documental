import type { Documento } from "./documento.types";

export interface BuscarDocumentosParams {
  q?: string;
  tipoDocumental?: string;
  especialidadCodigo?: string;
  etapaCodigo?: string;
  confidencialidad?: string;
  estado?: string;
  revision?: string;
  soloVigentes?: boolean;
  fechaDesde?: string;
  fechaHasta?: string;
  palabraClave?: string;
  proyectoRelacionado?: string;
  expedienteId?: string;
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
