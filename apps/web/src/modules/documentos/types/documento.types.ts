import type { Expediente } from "@/modules/expedientes";

export type DocumentoEstado = "ACTIVO" | "ARCHIVADO" | "ANULADO";

export interface Documento {
  id: string;
  expedienteId: string | null;
  expediente?: Pick<Expediente, "id" | "codigo" | "titulo"> | null;
  codigo: string | null;
  titulo: string;
  descripcion: string | null;
  tipoDocumental: string | null;
  nombreArchivo: string;
  mimeType: string;
  tamanoBytes: number;
  alfrescoNodeId: string;
  alfrescoPath: string | null;
  versionLabel: string;
  estado: DocumentoEstado;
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
  codigo?: string;
  descripcion?: string;
  tipoDocumental?: string;
  comment?: string;
}

export interface UploadVersionPayload {
  file: File;
  majorVersion?: boolean;
  comment?: string;
}
