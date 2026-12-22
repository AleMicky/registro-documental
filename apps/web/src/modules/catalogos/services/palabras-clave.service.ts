import { api } from "@/lib/api";
import type {
  CatPalabraClave,
  CreatePalabraClavePayload,
} from "../types/catalogos-maestros.types";

export async function listPalabrasClave(soloActivos = false, siteId?: string) {
  const { data } = await api.get<CatPalabraClave[]>(
    "/catalogos/palabras-clave",
    { params: { soloActivos, ...(siteId ? { siteId } : {}) } },
  );
  return data;
}

export async function createPalabraClave(payload: CreatePalabraClavePayload) {
  const { data } = await api.post<CatPalabraClave>(
    "/catalogos/palabras-clave",
    payload,
  );
  return data;
}

export async function aprobarPalabraClave(id: string) {
  const { data } = await api.post<CatPalabraClave>(
    `/catalogos/palabras-clave/${id}/aprobar`,
  );
  return data;
}

export async function deletePalabraClave(id: string) {
  await api.delete(`/catalogos/palabras-clave/${id}`);
}
