import { api } from "@/lib/api";
import type {
  CarpetaAlfrescoMetadatos,
  CarpetaMetadatosConfigItem,
  CarpetaMetadatosDetalle,
  UpdateCarpetaAlfrescoMetadatosPayload,
  UpsertCarpetaMetadatosConfigPayload,
} from "../types/carpeta-metadatos.types";

export async function getCarpetaMetadatosDetalle(
  nodeId: string,
): Promise<CarpetaMetadatosDetalle> {
  const { data } = await api.get<CarpetaMetadatosDetalle>(
    `/repositorio/carpetas/${encodeURIComponent(nodeId)}/metadatos`,
  );
  return data;
}

export async function getCarpetaMetadatosEfectiva(
  nodeId: string,
): Promise<CarpetaMetadatosConfigItem | null> {
  const { data } = await api.get<CarpetaMetadatosConfigItem | null>(
    `/repositorio/carpetas/${encodeURIComponent(nodeId)}/metadatos/efectiva`,
  );
  return data ?? null;
}

export async function updateCarpetaAlfrescoMetadatos(
  nodeId: string,
  payload: UpdateCarpetaAlfrescoMetadatosPayload,
): Promise<CarpetaAlfrescoMetadatos> {
  const { data } = await api.put<CarpetaAlfrescoMetadatos>(
    `/repositorio/carpetas/${encodeURIComponent(nodeId)}/metadatos/alfresco`,
    payload,
  );
  return data;
}

export async function upsertCarpetaMetadatosConfig(
  nodeId: string,
  payload: UpsertCarpetaMetadatosConfigPayload,
): Promise<CarpetaMetadatosConfigItem> {
  const { data } = await api.put<CarpetaMetadatosConfigItem>(
    `/repositorio/carpetas/${encodeURIComponent(nodeId)}/metadatos/config`,
    payload,
  );
  return data;
}

export async function deleteCarpetaMetadatosConfig(
  nodeId: string,
): Promise<void> {
  await api.delete(
    `/repositorio/carpetas/${encodeURIComponent(nodeId)}/metadatos/config`,
  );
}
