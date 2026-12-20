import { api } from "@/lib/api";
import type {
  CreateRolPayload,
  ListRolesParams,
  SeguridadRol,
  SeguridadRolDetalle,
  UpdateRolPayload,
} from "../types/roles.types";

export async function listRoles(
  params: ListRolesParams = {},
): Promise<SeguridadRol[]> {
  const { data } = await api.get<SeguridadRol[]>("/seguridad/roles", {
    params,
  });
  return data;
}

export async function getRolDetalle(name: string): Promise<SeguridadRolDetalle> {
  const { data } = await api.get<SeguridadRolDetalle>(
    `/seguridad/roles/${encodeURIComponent(name)}`,
  );
  return data;
}

export async function createRol(payload: CreateRolPayload): Promise<SeguridadRol> {
  const { data } = await api.post<SeguridadRol>("/seguridad/roles", payload);
  return data;
}

export async function updateRol(
  name: string,
  payload: UpdateRolPayload,
): Promise<SeguridadRol> {
  const { data } = await api.patch<SeguridadRol>(
    `/seguridad/roles/${encodeURIComponent(name)}`,
    payload,
  );
  return data;
}

export async function deleteRol(name: string): Promise<void> {
  await api.delete(`/seguridad/roles/${encodeURIComponent(name)}`);
}
