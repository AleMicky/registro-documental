import type { Expediente } from "@/modules/expedientes";

export type DocumentoEstado = "ACTIVO" | "ARCHIVADO" | "ANULADO";

export type DocumentoConfidencialidad =
  | "PUBLICA"
  | "INTERNA"
  | "CONFIDENCIAL"
  | "RESERVADA";

export interface Documento {
  id: string;
  expedienteId: string | null;
  expediente?: Pick<Expediente, "id" | "codigo" | "titulo"> | null;
  codigo: string | null;
  titulo: string;
  descripcion: string | null;
  tipoDocumental: string | null;
  confidencialidad: DocumentoConfidencialidad | null;
  nombreArchivo: string;
  mimeType: string;
  tamanoBytes: number;
  alfrescoNodeId: string;
  alfrescoPath: string | null;
  versionLabel: string;
  estado: DocumentoEstado;
  metadatos?: Record<string, unknown>;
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
}

export interface CreateDocumentoPayload {
  file: File;
  titulo: string;
  expedienteId?: string;
  parentFolderId?: string;
  codigo?: string;
  descripcion?: string;
  tipoDocumental?: string;
  confidencialidad?: DocumentoConfidencialidad;
  comment?: string;
  metadatos?: Record<string, unknown>;
}

export interface UpdateDocumentoPayload {
  titulo?: string;
  descripcion?: string;
  tipoDocumental?: string;
  confidencialidad?: DocumentoConfidencialidad;
  estado?: DocumentoEstado;
  nombreArchivo?: string;
  metadatos?: Record<string, unknown>;
}
