import { api } from "@/lib/api";
import type { AlfrescoVersionList } from "@/modules/alfresco";
import type { PaginatedResponse } from "@/types/pagination.types";
import type {
  BuscarDocumentosParams,
  CatalogarDocumentoPayload,
  CreateDocumentoPayload,
  Documento,
  FolderDocumentsResponse,
  ListDocumentosParams,
  MoveDocumentoPayload,
  SearchDocumentosResponse,
  UpdateDocumentoPayload,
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

export async function getDocumentoById(id: string): Promise<Documento> {
  const { data } = await api.get<Documento>(`/documentos/${id}`);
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
  if (payload.metadatos && Object.keys(payload.metadatos).length > 0) {
    formData.append("metadatos", JSON.stringify(payload.metadatos));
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

export async function updateDocumento(
  id: string,
  payload: UpdateDocumentoPayload,
): Promise<Documento> {
  const { data } = await api.patch<Documento>(`/documentos/${id}`, payload);
  return data;
}

export async function catalogarDocumento(
  payload: CatalogarDocumentoPayload,
): Promise<Documento> {
  const { data } = await api.post<Documento>("/documentos/catalogar", payload);
  return data;
}

export async function moverDocumento(
  id: string,
  payload: MoveDocumentoPayload,
): Promise<Documento> {
  const { data } = await api.post<Documento>(
    `/documentos/${id}/mover`,
    payload,
  );
  return data;
}

export async function buscarDocumentos(
  params: BuscarDocumentosParams,
): Promise<SearchDocumentosResponse> {
  const { data } = await api.get<SearchDocumentosResponse>(
    "/documentos/buscar",
    { params },
  );
  return data;
}

export async function fetchNodePreviewBlob(nodeId: string): Promise<{
  blob: Blob;
  contentType: string;
}> {
  const response = await api.get<Blob>(
    `/alfresco/documents/${encodeURIComponent(nodeId)}/content`,
    {
      params: { attachment: false },
      responseType: "blob",
    },
  );

  const contentType =
    (response.headers["content-type"] as string | undefined) ||
    response.data.type ||
    "application/octet-stream";

  return { blob: response.data, contentType };
}
