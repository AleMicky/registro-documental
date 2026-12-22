import { api } from "@/lib/api";
import type {
  CatTipoDocumental,
  CreateTipoDocumentalPayload,
  RetencionAlertasResponse,
  SugerirCodigoDocumentalResponse,
  UpdateTipoDocumentalPayload,
} from "../types/tipos-documentales.types";

export async function listTiposDocumentales(
  soloActivos = false,
  siteId?: string,
): Promise<CatTipoDocumental[]> {
  const { data } = await api.get<CatTipoDocumental[]>(
    "/catalogos/tipos-documentales",
    { params: { soloActivos, ...(siteId ? { siteId } : {}) } },
  );
  return data;
}

export async function sugerirCodigoDocumental(
  tipoCodigo: string,
): Promise<SugerirCodigoDocumentalResponse> {
  const { data } = await api.get<SugerirCodigoDocumentalResponse>(
    `/catalogos/tipos-documentales/${encodeURIComponent(tipoCodigo)}/sugerir-codigo`,
  );
  return data;
}

export async function createTipoDocumental(
  payload: CreateTipoDocumentalPayload,
): Promise<CatTipoDocumental> {
  const { data } = await api.post<CatTipoDocumental>(
    "/catalogos/tipos-documentales",
    payload,
  );
  return data;
}

export async function updateTipoDocumental(
  id: string,
  payload: UpdateTipoDocumentalPayload,
): Promise<CatTipoDocumental> {
  const { data } = await api.patch<CatTipoDocumental>(
    `/catalogos/tipos-documentales/${id}`,
    payload,
  );
  return data;
}

export async function deleteTipoDocumental(id: string): Promise<void> {
  await api.delete(`/catalogos/tipos-documentales/${id}`);
}

export async function getRetencionAlertas(): Promise<RetencionAlertasResponse> {
  const { data } = await api.get<RetencionAlertasResponse>(
    "/catalogos/retencion/alertas",
  );
  return data;
}
