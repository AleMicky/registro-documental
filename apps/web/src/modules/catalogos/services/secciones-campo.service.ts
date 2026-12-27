import { api } from "@/lib/api";

export interface SeccionCampoItem {
  id: string;
  siteId: string;
  nombre: string;
}

const BASE = "/catalogos/secciones-campo";

export async function listSeccionesCampo(
  siteId: string,
): Promise<SeccionCampoItem[]> {
  const { data } = await api.get<SeccionCampoItem[]>(BASE, {
    params: { siteId },
  });
  return data;
}

export async function createSeccionCampo(payload: {
  siteId: string;
  nombre: string;
}): Promise<SeccionCampoItem> {
  const { data } = await api.post<SeccionCampoItem>(BASE, payload);
  return data;
}

export async function updateSeccionCampo(
  id: string,
  nombre: string,
): Promise<SeccionCampoItem> {
  const { data } = await api.patch<SeccionCampoItem>(
    `${BASE}/${encodeURIComponent(id)}`,
    { nombre },
  );
  return data;
}

export async function deleteSeccionCampo(id: string): Promise<void> {
  await api.delete(`${BASE}/${encodeURIComponent(id)}`);
}
