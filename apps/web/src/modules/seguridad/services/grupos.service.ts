import { api } from "@/lib/api";
import type {
  CreateGrupoPayload,
  ListGruposParams,
  SeguridadGrupo,
  SeguridadGrupoDetalle,
  UpdateGrupoPayload,
} from "../types/grupos.types";

export async function listGrupos(
  params: ListGruposParams = {},
): Promise<SeguridadGrupo[]> {
  const { data } = await api.get<SeguridadGrupo[]>("/seguridad/grupos", {
    params,
  });
  return data;
}

export async function getGrupoDetalle(
  id: string,
): Promise<SeguridadGrupoDetalle> {
  const { data } = await api.get<SeguridadGrupoDetalle>(
    `/seguridad/grupos/${encodeURIComponent(id)}`,
  );
  return data;
}

export async function createGrupo(
  payload: CreateGrupoPayload,
): Promise<SeguridadGrupoDetalle> {
  const { data } = await api.post<SeguridadGrupoDetalle>(
    "/seguridad/grupos",
    payload,
  );
  return data;
}

export async function updateGrupo(
  id: string,
  payload: UpdateGrupoPayload,
): Promise<SeguridadGrupo> {
  const { data } = await api.patch<SeguridadGrupo>(
    `/seguridad/grupos/${encodeURIComponent(id)}`,
    payload,
  );
  return data;
}

export async function syncGrupoRoles(
  id: string,
  roles: string[],
): Promise<SeguridadGrupoDetalle> {
  const { data } = await api.put<SeguridadGrupoDetalle>(
    `/seguridad/grupos/${encodeURIComponent(id)}/roles`,
    { roles },
  );
  return data;
}

export async function addGrupoMiembros(
  id: string,
  userIds: string[],
): Promise<SeguridadGrupoDetalle> {
  const { data } = await api.post<SeguridadGrupoDetalle>(
    `/seguridad/grupos/${encodeURIComponent(id)}/miembros`,
    { userIds },
  );
  return data;
}

export async function removeGrupoMiembro(
  id: string,
  userId: string,
): Promise<void> {
  await api.delete(
    `/seguridad/grupos/${encodeURIComponent(id)}/miembros/${encodeURIComponent(userId)}`,
  );
}

export async function deleteGrupo(id: string): Promise<void> {
  await api.delete(`/seguridad/grupos/${encodeURIComponent(id)}`);
}
