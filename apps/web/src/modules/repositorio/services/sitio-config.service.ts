import { api } from "@/lib/api";
import type {
  SitioConfigDetalle,
  SitioConfigItem,
  SitioCorrelativoItem,
  UpsertSitioConfigPayload,
} from "../types/sitio-config.types";

export async function getSitioConfig(
  siteId: string,
): Promise<SitioConfigDetalle> {
  const { data } = await api.get<SitioConfigDetalle>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/config`,
  );
  return data;
}

export async function upsertSitioConfig(
  siteId: string,
  payload: UpsertSitioConfigPayload,
): Promise<SitioConfigItem> {
  const { data } = await api.put<SitioConfigItem>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/config`,
    payload,
  );
  return data;
}

export async function resetSitioConfig(siteId: string): Promise<void> {
  await api.delete(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/config`,
  );
}

export async function listSitioCorrelativos(
  siteId: string,
): Promise<SitioCorrelativoItem[]> {
  const { data } = await api.get<SitioCorrelativoItem[]>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/correlativos`,
  );
  return data;
}
