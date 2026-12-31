import type { Expediente } from "@/modules/expedientes";

/** Código de cat_estados_documentales. */
export type DocumentoEstado = string;

/** Código de cat_niveles_confidencialidad. */
export type DocumentoConfidencialidad = string;

export interface Documento {
  id: string;
  expedienteId: string | null;
  expediente?: Pick<Expediente, "id" | "codigo" | "titulo"> | null;
  codigo: string | null;
  codigoBase?: string | null;
  revision?: string;
  codigoOrigen?: string | null;
  titulo: string;
  descripcion: string | null;
  tipoDocumental: string | null;
  especialidadCodigo?: string | null;
  etapaCodigo?: string | null;
  confidencialidad: DocumentoConfidencialidad | null;
  fechaDocumento?: string | null;
  fechaNoIdentificada?: boolean;
  alfrescoSyncPendiente?: boolean;
  fechaUltimaRevision?: string | null;
  fechaAprobacion?: string | null;
  responsable?: string | null;
  elaboro?: string | null;
  reviso?: string[];
  aprobo?: string | null;
  evidenciaAprobacion?: string | null;
  formatoExtension?: string | null;
  palabrasClave?: string[];
  proyectosRelacionados?: string[];
  nombreArchivo: string;
  mimeType: string;
  tamanoBytes: number;
  alfrescoNodeId: string;
  alfrescoPath: string | null;
  versionLabel: string;
  estado: DocumentoEstado;
  metadatosExtra?: Record<string, unknown>;
  creadoPor: string;
  actualizadoPor: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListDocumentosParams {
  page?: number;
  limit?: number;
  expedienteId?: string;
  tipoDocumental?: string;
  estado?: DocumentoEstado;
  search?: string;
  /** Columna por la que ordena la API; sin ella, los más recientes primero. */
  ordenarPor?: string;
  direccion?: "asc" | "desc";
}

export interface CreateDocumentoPayload {
  file: File;
  titulo: string;
  expedienteId?: string;
  proyectoCodigo?: string;
  parentFolderId?: string;
  codigo?: string;
  revision?: string;
  codigoOrigen?: string;
  descripcion?: string;
  tipoDocumental?: string;
  especialidadCodigo?: string;
  etapaCodigo?: string;
  confidencialidad?: DocumentoConfidencialidad;
  fechaDocumento?: string;
  fechaNoIdentificada?: boolean;
  responsable?: string;
  elaboro?: string;
  reviso?: string[];
  aprobo?: string;
  evidenciaAprobacion?: string;
  palabrasClave?: string[];
  proyectosRelacionados?: string[];
  metadatosExtra?: Record<string, unknown>;
  comment?: string;
}

export interface UpdateDocumentoPayload {
  titulo?: string;
  descripcion?: string;
  codigoOrigen?: string;
  tipoDocumental?: string;
  especialidadCodigo?: string;
  etapaCodigo?: string;
  confidencialidad?: DocumentoConfidencialidad;
  estado?: DocumentoEstado;
  fechaDocumento?: string;
  fechaNoIdentificada?: boolean;
  responsable?: string;
  elaboro?: string;
  reviso?: string[];
  aprobo?: string;
  evidenciaAprobacion?: string;
  palabrasClave?: string[];
  proyectosRelacionados?: string[];
  metadatosExtra?: Record<string, unknown>;
  nombreArchivo?: string;
}
