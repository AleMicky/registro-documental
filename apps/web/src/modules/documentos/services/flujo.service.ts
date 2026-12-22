import { api } from "@/lib/api";
import type { Documento } from "../types/documento.types";
import type {
  CatFlujoTransicion,
  DocumentoFlujoEvento,
  DocumentoRevision,
  EjecutarTransicionPayload,
} from "../types/flujo.types";

export async function listTransicionesDisponibles(documentoId: string) {
  const { data } = await api.get<CatFlujoTransicion[]>(
    `/documentos/${documentoId}/flujo/transiciones`,
  );
  return data;
}

export async function ejecutarTransicionFlujo(
  documentoId: string,
  payload: EjecutarTransicionPayload,
) {
  const { data } = await api.post<Documento>(
    `/documentos/${documentoId}/flujo/transicionar`,
    payload,
  );
  return data;
}

export async function listHistorialFlujo(documentoId: string) {
  const { data } = await api.get<DocumentoFlujoEvento[]>(
    `/documentos/${documentoId}/flujo/historial`,
  );
  return data;
}

export async function listRevisionesDocumento(documentoId: string) {
  const { data } = await api.get<DocumentoRevision[]>(
    `/documentos/${documentoId}/revisiones`,
  );
  return data;
}

export async function downloadVersionHistorica(
  documentoId: string,
  versionId: string,
  fileName: string,
) {
  const response = await api.get<Blob>(
    `/documentos/${documentoId}/versions/${encodeURIComponent(versionId)}/download`,
    { params: { attachment: true }, responseType: "blob" },
  );
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
