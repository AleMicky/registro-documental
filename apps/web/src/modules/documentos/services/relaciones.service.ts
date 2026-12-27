import { api } from "@/lib/api";
import type {
  CrearRelacionPayload,
  DocumentoRelacion,
  TipoRelacionDocumento,
} from "../types/relaciones.types";

export async function listTiposRelacion() {
  const { data } = await api.get<TipoRelacionDocumento[]>(
    "/documentos/relaciones/tipos",
  );
  return data;
}

export async function listRelaciones(documentoId: string) {
  const { data } = await api.get<DocumentoRelacion[]>(
    `/documentos/${documentoId}/relaciones`,
  );
  return data;
}

export async function crearRelacion(
  documentoId: string,
  payload: CrearRelacionPayload,
) {
  const { data } = await api.post<DocumentoRelacion>(
    `/documentos/${documentoId}/relaciones`,
    payload,
  );
  return data;
}

export async function sincronizarRelacion(
  documentoId: string,
  relacionId: string,
) {
  const { data } = await api.post<{ syncPendiente: boolean }>(
    `/documentos/${documentoId}/relaciones/${relacionId}/sincronizar`,
  );
  return data;
}

export async function eliminarRelacion(
  documentoId: string,
  relacionId: string,
) {
  await api.delete(`/documentos/${documentoId}/relaciones/${relacionId}`);
}
