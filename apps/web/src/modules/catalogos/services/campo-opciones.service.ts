import { api } from "@/lib/api";
import type {
  CampoAtributoItem,
  CampoOpcionesResponse,
  SaveCampoOpcionPayload,
} from "../types/campo-opciones.types";

const BASE = "/catalogos/campo-opciones";

export async function listCampoOpciones(
  siteId?: string,
  todos = false,
): Promise<CampoOpcionesResponse> {
  const { data } = await api.get<CampoOpcionesResponse>(BASE, {
    params: { siteId: siteId || undefined, todos: todos || undefined },
  });
  return data;
}

export async function saveCampoOpcion(
  payload: SaveCampoOpcionPayload,
  id?: string,
): Promise<void> {
  if (id) await api.put(`${BASE}/${encodeURIComponent(id)}`, payload);
  else await api.post(BASE, payload);
}

export async function deleteCampoOpcion(id: string): Promise<void> {
  await api.delete(`${BASE}/${encodeURIComponent(id)}`);
}

export async function createCampoAtributo(
  payload: Omit<CampoAtributoItem, "id">,
): Promise<void> {
  await api.post(`${BASE}/atributos`, payload);
}

export async function deleteCampoAtributo(id: string): Promise<void> {
  await api.delete(`${BASE}/atributos/${encodeURIComponent(id)}`);
}
