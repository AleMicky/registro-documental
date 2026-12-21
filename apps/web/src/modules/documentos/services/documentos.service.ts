import { api } from "@/lib/api";
import type { PaginatedResponse } from "@/types/pagination.types";
import type {
  CreateDocumentoPayload,
  Documento,
  ListDocumentosParams,
  UpdateDocumentoPayload,
} from "../types/documento.types";

export async function listDocumentos(
  params: ListDocumentosParams = {},
): Promise<PaginatedResponse<Documento>> {
  const { data } = await api.get<PaginatedResponse<Documento>>("/documentos", {
    params,
  });
  return data;
}

export async function getDocumentoById(id: string): Promise<Documento> {
  const { data } = await api.get<Documento>(`/documentos/${id}`);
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
  if (payload.parentFolderId) {
    formData.append("parentFolderId", payload.parentFolderId);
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
  if (payload.confidencialidad) {
    formData.append("confidencialidad", payload.confidencialidad);
  }
  if (payload.comment) {
    formData.append("comment", payload.comment);
  }
  if (payload.metadatos && Object.keys(payload.metadatos).length > 0) {
    formData.append("metadatos", JSON.stringify(payload.metadatos));
  }

  const { data } = await api.post<Documento>("/documentos", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function updateDocumento(
  id: string,
  payload: UpdateDocumentoPayload,
): Promise<Documento> {
  const { data } = await api.patch<Documento>(`/documentos/${id}`, payload);
  return data;
}

export async function deleteDocumento(
  id: string,
  permanent = false,
): Promise<void> {
  await api.delete(`/documentos/${id}`, { params: { permanent } });
}
