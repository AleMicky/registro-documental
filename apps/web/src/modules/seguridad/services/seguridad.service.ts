import { api } from "@/lib/api";
import type { PaginatedResponse } from "@/types/pagination.types";
import type {
  AlfrescoUsuariosPreviewResponse,
  CreateGrupoPayload,
  CreateRolPayload,
  CreateUsuarioPayload,
  ImportAlfrescoUsersPayload,
  ImportAlfrescoUsersResult,
  KeycloakHealthStatus,
  ListGruposParams,
  ListRolesParams,
  ListUsuariosParams,
  ResetPasswordPayload,
  ResetUsuarioTwoFactorResult,
  SeguridadAccesoResponse,
  SeguridadGrupo,
  SeguridadGrupoDetalle,
  SeguridadRol,
  SeguridadRolDetalle,
  SeguridadUsuario,
  SeguridadUsuarioDetalle,
  SeguridadUsuarioTwoFactorStatus,
  UpdateGrupoPayload,
  UpdateRolPayload,
  UpdateUsuarioPayload,
} from "../types/seguridad.types";

export async function getMiAcceso(): Promise<SeguridadAccesoResponse> {
  const { data } = await api.get<SeguridadAccesoResponse>("/seguridad/mi-acceso");
  return data;
}

export async function getMiTwoFactorStatus(): Promise<SeguridadUsuarioTwoFactorStatus> {
  const { data } = await api.get<SeguridadUsuarioTwoFactorStatus>(
    "/seguridad/mi-2fa",
  );
  return data;
}

export async function getKeycloakHealth(): Promise<KeycloakHealthStatus> {
  const { data } = await api.get<KeycloakHealthStatus>("/seguridad/health");
  return data;
}

// ==================== USUARIOS ====================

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

// ==================== ROLES ====================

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

// ==================== GRUPOS ====================

export async function listGrupos(
  params: ListGruposParams = {},
): Promise<SeguridadGrupo[]> {
  const { data } = await api.get<SeguridadGrupo[]>("/seguridad/grupos", {
    params,
  });
  return data;
}

export async function getGrupoDetalle(id: string): Promise<SeguridadGrupoDetalle> {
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

// ==================== IMPORTACIÓN ALFRESCO ====================

export async function listAlfrescoUsuariosParaImportar(): Promise<AlfrescoUsuariosPreviewResponse> {
  const { data } = await api.get<AlfrescoUsuariosPreviewResponse>(
    "/seguridad/alfresco/usuarios",
  );
  return data;
}

export async function importarUsuariosAlfresco(
  payload: ImportAlfrescoUsersPayload,
): Promise<ImportAlfrescoUsersResult> {
  const { data } = await api.post<ImportAlfrescoUsersResult>(
    "/seguridad/alfresco/importar-usuarios",
    payload,
  );
  return data;
}
