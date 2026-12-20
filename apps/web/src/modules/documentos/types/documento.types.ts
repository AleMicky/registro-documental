import type { AlfrescoSiteRole } from "@/modules/alfresco";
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
  area: string | null;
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
}

export interface SelectedSpaceFolder {
  folderId: string;
  folderName: string;
  siteId: string;
  siteTitle: string;
  siteRole: AlfrescoSiteRole;
  displayPath: string;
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
  area?: string;
  confidencialidad?: DocumentoConfidencialidad;
  comment?: string;
  metadatos?: Record<string, unknown>;
}

export interface UploadVersionPayload {
  file: File;
  majorVersion?: boolean;
  comment?: string;
}

export interface UpdateDocumentoPayload {
  titulo?: string;
  descripcion?: string;
  tipoDocumental?: string;
  area?: string;
  confidencialidad?: DocumentoConfidencialidad;
  estado?: DocumentoEstado;
  nombreArchivo?: string;
  metadatos?: Record<string, unknown>;
}

export interface CatalogarDocumentoPayload {
  alfrescoNodeId: string;
  titulo: string;
  codigo?: string;
  descripcion?: string;
  tipoDocumental?: string;
  area?: string;
  confidencialidad?: DocumentoConfidencialidad;
  expedienteId?: string;
  metadatos?: Record<string, unknown>;
}

export interface MoveDocumentoPayload {
  expedienteId?: string;
  targetFolderId?: string;
}

export interface BuscarDocumentosParams {
  q?: string;
  area?: string;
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
