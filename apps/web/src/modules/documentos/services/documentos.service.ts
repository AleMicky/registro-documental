import { api } from "@/lib/api";
import type { AlfrescoVersionList } from "@/modules/alfresco";
import type { PaginatedResponse } from "@/types/pagination.types";
import type {
  CreateDocumentoPayload,
  Documento,
  FolderDocumentsResponse,
  ListDocumentosParams,
  UploadVersionPayload,
} from "../types/documento.types";

export async function listDocumentos(
  params: ListDocumentosParams = {},
): Promise<PaginatedResponse<Documento>> {
  const { data } = await api.get<PaginatedResponse<Documento>>("/documentos", {
    params,
  });
  return data;
}

export async function listDocumentosByFolder(
  folderId: string,
  siteId?: string | null,
): Promise<FolderDocumentsResponse> {
  const { data } = await api.get<FolderDocumentsResponse>(
    `/documentos/by-folder/${encodeURIComponent(folderId)}`,
    {
      params: siteId ? { siteId } : undefined,
    },
  );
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
  if (payload.area) {
    formData.append("area", payload.area);
  }
  if (payload.confidencialidad) {
    formData.append("confidencialidad", payload.confidencialidad);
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
