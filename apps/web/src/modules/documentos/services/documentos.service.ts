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

  const simpleFields: Array<[string, string | undefined]> = [
    ["expedienteId", payload.expedienteId],
    ["proyectoCodigo", payload.proyectoCodigo],
    ["parentFolderId", payload.parentFolderId],
    ["codigo", payload.codigo],
    ["revision", payload.revision],
    ["codigoOrigen", payload.codigoOrigen],
    ["descripcion", payload.descripcion],
    ["tipoDocumental", payload.tipoDocumental],
    ["especialidadCodigo", payload.especialidadCodigo],
    ["etapaCodigo", payload.etapaCodigo],
    ["confidencialidad", payload.confidencialidad],
    ["fechaDocumento", payload.fechaDocumento],
    ["responsable", payload.responsable],
    ["elaboro", payload.elaboro],
    ["aprobo", payload.aprobo],
    ["evidenciaAprobacion", payload.evidenciaAprobacion],
    ["comment", payload.comment],
  ];

  for (const [key, value] of simpleFields) {
    if (value) formData.append(key, value);
  }

  if (payload.fechaNoIdentificada !== undefined) {
    formData.append("fechaNoIdentificada", String(payload.fechaNoIdentificada));
  }
  if (payload.reviso?.length) {
    formData.append("reviso", JSON.stringify(payload.reviso));
  }
  if (payload.palabrasClave?.length) {
    formData.append("palabrasClave", JSON.stringify(payload.palabrasClave));
  }
  if (payload.proyectosRelacionados?.length) {
    formData.append(
      "proyectosRelacionados",
      JSON.stringify(payload.proyectosRelacionados),
    );
  }
  if (
    payload.metadatosExtra &&
    Object.keys(payload.metadatosExtra).length > 0
  ) {
    formData.append("metadatosExtra", JSON.stringify(payload.metadatosExtra));
  }

  const { data } = await api.post<Documento>("/documentos", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    // Los archivos pesados superan el límite general de 30 s; cortar antes
    // de tiempo marca error en algo que el servidor sí registra.
    timeout: 10 * 60_000,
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

export async function resincronizarDocumento(id: string): Promise<Documento> {
  const { data } = await api.post<Documento>(`/documentos/${id}/sincronizar`);
  return data;
}
