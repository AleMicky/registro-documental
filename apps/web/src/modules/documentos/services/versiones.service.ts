import { api } from "@/lib/api";
import type { AlfrescoVersionList } from "@/modules/alfresco";
import type { Documento } from "../types/documento.types";
import type { UploadVersionPayload } from "../types/versiones.types";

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

export async function restaurarDocumentoVersion(
  id: string,
  versionId: string,
  motivo: string,
): Promise<Documento> {
  const { data } = await api.post<Documento>(
    `/documentos/${id}/versions/${encodeURIComponent(versionId)}/restaurar`,
    { motivo },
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

  guardarArchivo(response.data, doc.nombreArchivo);
}

/** Descarga un archivo de Alfresco aunque no tenga ficha. */
export async function downloadNodo(
  nodeId: string,
  nombreArchivo: string,
): Promise<void> {
  const response = await api.get<Blob>(
    `/alfresco/documents/${encodeURIComponent(nodeId)}/content`,
    { params: { attachment: true }, responseType: "blob" },
  );
  guardarArchivo(response.data, nombreArchivo);
}

function guardarArchivo(blob: Blob, nombreArchivo: string) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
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
