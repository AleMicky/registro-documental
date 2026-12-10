import { api } from "@/lib/api";
import type { Expediente, PaginatedResponse } from "./expedientes.service";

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

export interface AlfrescoHealthStatus {
  status: "up" | "down";
  url: string;
  message?: string;
}

export interface AlfrescoVersion {
  id: string;
  name: string;
  modifiedAt?: string;
  modifiedByUser?: {
    id: string;
    displayName: string;
  };
  content?: {
    mimeType: string;
    sizeInBytes: number;
  };
  versionComment?: string;
}

export interface AlfrescoVersionList {
  items: AlfrescoVersion[];
  pagination: {
    count: number;
    hasMoreItems: boolean;
    totalItems?: number;
    skipCount: number;
    maxItems: number;
  };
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

export async function checkAlfrescoHealth(): Promise<AlfrescoHealthStatus> {
  const { data } = await api.get<AlfrescoHealthStatus>("/alfresco/health");
  return data;
}

export async function listDocumentos(
  params: ListDocumentosParams = {},
): Promise<PaginatedResponse<Documento>> {
  const { data } = await api.get<PaginatedResponse<Documento>>("/documentos", {
    params,
  });
  return data;
}

export async function createDocumento(
  payload: CreateDocumentoPayload,
): Promise<Documento> {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("titulo", payload.titulo);

  if (payload.expedienteId) {
    formData.append("expedienteId", payload.expedienteId);
  }
  if (payload.codigo) {
    formData.append("codigo", payload.codigo);
  }
  if (payload.descripcion) {
    formData.append("descripcion", payload.descripcion);
  }
  if (payload.tipoDocumental) {
    formData.append("tipoDocumental", payload.tipoDocumental);
  }
  if (payload.comment) {
    formData.append("comment", payload.comment);
  }

  const { data } = await api.post<Documento>("/documentos", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function uploadDocumentoVersion(
  id: string,
  payload: UploadVersionPayload,
): Promise<Documento> {
  const formData = new FormData();
  formData.append("file", payload.file);
  if (payload.majorVersion !== undefined) {
    formData.append("majorVersion", String(payload.majorVersion));
  }
  if (payload.comment) {
    formData.append("comment", payload.comment);
  }

  const { data } = await api.put<Documento>(
    `/documentos/${id}/version`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  );
  return data;
}

export async function listDocumentoVersions(
  id: string,
): Promise<AlfrescoVersionList> {
  const { data } = await api.get<AlfrescoVersionList>(
    `/documentos/${id}/versions`,
  );
  return data;
}

export async function downloadDocumento(
  doc: Pick<Documento, "id" | "nombreArchivo">,
): Promise<void> {
  const response = await api.get<Blob>(`/documentos/${doc.id}/download`, {
    params: { attachment: true },
    responseType: "blob",
  });

  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = doc.nombreArchivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}

export async function deleteDocumento(
  id: string,
  permanent = false,
): Promise<void> {
  await api.delete(`/documentos/${id}`, { params: { permanent } });
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`;
}
