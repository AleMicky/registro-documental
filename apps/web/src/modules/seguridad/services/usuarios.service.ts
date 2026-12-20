import { api } from "@/lib/api";
import type { PaginatedResponse } from "@/types/pagination.types";
import type {
  CreateUsuarioPayload,
  ListUsuariosParams,
  ResetPasswordPayload,
  ResetUsuarioTwoFactorResult,
  SeguridadUsuario,
  SeguridadUsuarioDetalle,
  SeguridadUsuarioTwoFactorStatus,
  UpdateUsuarioPayload,
} from "../types/usuarios.types";

export async function listUsuarios(
  params: ListUsuariosParams = {},
): Promise<PaginatedResponse<SeguridadUsuario>> {
  const { data } = await api.get<PaginatedResponse<SeguridadUsuario>>(
    "/seguridad/usuarios",
    { params },
  );
  return data;
}

export async function getUsuarioDetalle(
  id: string,
): Promise<SeguridadUsuarioDetalle> {
  const { data } = await api.get<SeguridadUsuarioDetalle>(
    `/seguridad/usuarios/${encodeURIComponent(id)}`,
  );
  return data;
}

export async function createUsuario(
  payload: CreateUsuarioPayload,
): Promise<SeguridadUsuarioDetalle> {
  const { data } = await api.post<SeguridadUsuarioDetalle>(
    "/seguridad/usuarios",
    payload,
  );
  return data;
}

export async function updateUsuario(
  id: string,
  payload: UpdateUsuarioPayload,
): Promise<SeguridadUsuario> {
  const { data } = await api.patch<SeguridadUsuario>(
    `/seguridad/usuarios/${encodeURIComponent(id)}`,
    payload,
  );
  return data;
}

export async function resetUsuarioPassword(
  id: string,
  payload: ResetPasswordPayload,
): Promise<{ ok: boolean; alfrescoSynced?: boolean }> {
  const { data } = await api.patch<{ ok: boolean; alfrescoSynced?: boolean }>(
    `/seguridad/usuarios/${encodeURIComponent(id)}/password`,
    payload,
  );
  return data;
}

export async function getUsuarioTwoFactorStatus(
  id: string,
): Promise<SeguridadUsuarioTwoFactorStatus> {
  const { data } = await api.get<SeguridadUsuarioTwoFactorStatus>(
    `/seguridad/usuarios/${encodeURIComponent(id)}/2fa`,
  );
  return data;
}

export async function requireUsuarioTwoFactor(
  id: string,
): Promise<SeguridadUsuarioTwoFactorStatus> {
  const { data } = await api.post<SeguridadUsuarioTwoFactorStatus>(
    `/seguridad/usuarios/${encodeURIComponent(id)}/2fa/exigir`,
  );
  return data;
}

export async function clearRequireUsuarioTwoFactor(
  id: string,
): Promise<SeguridadUsuarioTwoFactorStatus> {
  const { data } = await api.delete<SeguridadUsuarioTwoFactorStatus>(
    `/seguridad/usuarios/${encodeURIComponent(id)}/2fa/exigir`,
  );
  return data;
}

export async function resetUsuarioTwoFactor(
  id: string,
  requireSetup = false,
): Promise<ResetUsuarioTwoFactorResult> {
  const { data } = await api.delete<ResetUsuarioTwoFactorResult>(
    `/seguridad/usuarios/${encodeURIComponent(id)}/2fa`,
    { data: { requireSetup } },
  );
  return data;
}

export async function syncUsuarioRoles(
  id: string,
  roles: string[],
): Promise<SeguridadUsuarioDetalle> {
  const { data } = await api.put<SeguridadUsuarioDetalle>(
    `/seguridad/usuarios/${encodeURIComponent(id)}/roles`,
    { roles },
  );
  return data;
}

export async function syncUsuarioGrupos(
  id: string,
  groupIds: string[],
): Promise<SeguridadUsuarioDetalle> {
  const { data } = await api.put<SeguridadUsuarioDetalle>(
    `/seguridad/usuarios/${encodeURIComponent(id)}/grupos`,
    { groupIds },
  );
  return data;
}

export async function deleteUsuario(id: string): Promise<void> {
  await api.delete(`/seguridad/usuarios/${encodeURIComponent(id)}`);
}
