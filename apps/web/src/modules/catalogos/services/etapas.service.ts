import { api } from "@/lib/api";
import type {
  CatEtapa,
  CreateEtapaPayload,
} from "../types/catalogos-maestros.types";

export async function listEtapas(soloActivos = false, siteId?: string) {
  const { data } = await api.get<CatEtapa[]>("/catalogos/etapas", {
    params: { soloActivos, ...(siteId ? { siteId } : {}) },
  });
  return data;
}

export async function createEtapa(payload: CreateEtapaPayload) {
  const { data } = await api.post<CatEtapa>("/catalogos/etapas", payload);
  return data;
}

export async function toggleEtapaActivo(id: string, activo: boolean) {
  const { data } = await api.patch<CatEtapa>(`/catalogos/etapas/${id}`, {
    activo,
  });
  return data;
}

export async function deleteEtapa(id: string) {
  await api.delete(`/catalogos/etapas/${id}`);
}
