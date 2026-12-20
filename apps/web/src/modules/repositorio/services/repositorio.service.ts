import { api } from "@/lib/api";
import type {
  AlfrescoSiteRole,
  CreateSitioPayload,
  DeletedNodeList,
  NodePermissionsDetail,
  RepoNodeItem,
  RepoNodeList,
  RepositorioAutoridadesResponse,
  RepositorioSiteGroupMember,
  RepositorioSitePersonMember,
  RepositorioSitio,
  RepositorioSitioDetalle,
  RepositorioSitioList,
  RepositorioSistemaEstadoResponse,
  UpdateNodePermissionsPayload,
  UpdateSitioPayload,
} from "../types/repositorio.types";

// ==================== SITIOS ====================

export async function listSitios(params?: {
  search?: string;
  skipCount?: number;
  maxItems?: number;
}): Promise<RepositorioSitioList> {
  const { data } = await api.get<RepositorioSitioList>("/repositorio/sitios", {
    params,
  });
  return data;
}

export async function getSitioDetalle(
  siteId: string,
): Promise<RepositorioSitioDetalle> {
  const { data } = await api.get<RepositorioSitioDetalle>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}`,
  );
  return data;
}

export async function createSitio(
  payload: CreateSitioPayload,
): Promise<RepositorioSitio> {
  const { data } = await api.post<RepositorioSitio>(
    "/repositorio/sitios",
    payload,
  );
  return data;
}

export async function updateSitio(
  siteId: string,
  payload: UpdateSitioPayload,
): Promise<RepositorioSitio> {
  const { data } = await api.patch<RepositorioSitio>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}`,
    payload,
  );
  return data;
}

export async function deleteSitio(
  siteId: string,
  permanent = false,
): Promise<void> {
  await api.delete(`/repositorio/sitios/${encodeURIComponent(siteId)}`, {
    params: { permanent },
  });
}

// ==================== MIEMBROS DE SITIO ====================

export async function addSiteGroupMember(
  siteId: string,
  payload: { groupId: string; role: AlfrescoSiteRole },
): Promise<RepositorioSiteGroupMember> {
  const { data } = await api.post<RepositorioSiteGroupMember>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/grupos`,
    payload,
  );
  return data;
}

export async function updateSiteGroupMemberRole(
  siteId: string,
  groupId: string,
  role: AlfrescoSiteRole,
): Promise<RepositorioSiteGroupMember> {
  const { data } = await api.patch<RepositorioSiteGroupMember>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/grupos/${encodeURIComponent(groupId)}`,
    { role },
  );
  return data;
}

export async function removeSiteGroupMember(
  siteId: string,
  groupId: string,
): Promise<void> {
  await api.delete(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/grupos/${encodeURIComponent(groupId)}`,
  );
}

export async function addSitePersonMember(
  siteId: string,
  payload: { username: string; role: AlfrescoSiteRole },
): Promise<RepositorioSitePersonMember> {
  const { data } = await api.post<RepositorioSitePersonMember>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/usuarios`,
    payload,
  );
  return data;
}

export async function updateSitePersonMemberRole(
  siteId: string,
  username: string,
  role: AlfrescoSiteRole,
): Promise<RepositorioSitePersonMember> {
  const { data } = await api.patch<RepositorioSitePersonMember>(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/usuarios/${encodeURIComponent(username)}`,
    { role },
  );
  return data;
}

export async function removeSitePersonMember(
  siteId: string,
  username: string,
): Promise<void> {
  await api.delete(
    `/repositorio/sitios/${encodeURIComponent(siteId)}/usuarios/${encodeURIComponent(username)}`,
  );
}

// ==================== CARPETAS Y PERMISOS ====================

export async function listRepoNodeChildren(
  nodeId: string,
  params?: { onlyFolders?: boolean; skipCount?: number; maxItems?: number },
): Promise<RepoNodeList> {
  const { data } = await api.get<RepoNodeList>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/hijos`,
    { params },
  );
  return data;
}

export async function createRepoFolder(payload: {
  parentId: string;
  name: string;
  title?: string;
  description?: string;
}): Promise<RepoNodeItem> {
  const { data } = await api.post<RepoNodeItem>(
    "/repositorio/carpetas",
    payload,
  );
  return data;
}

export async function updateRepoFolder(
  folderId: string,
  payload: { name?: string; title?: string; description?: string },
): Promise<RepoNodeItem> {
  const { data } = await api.patch<RepoNodeItem>(
    `/repositorio/carpetas/${encodeURIComponent(folderId)}`,
    payload,
  );
  return data;
}

export async function deleteRepoFolder(
  folderId: string,
  permanent = false,
): Promise<void> {
  await api.delete(`/repositorio/carpetas/${encodeURIComponent(folderId)}`, {
    params: { permanent },
  });
}

export async function getNodePermissions(
  nodeId: string,
): Promise<NodePermissionsDetail> {
  const { data } = await api.get<NodePermissionsDetail>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/permisos`,
  );
  return data;
}

export async function updateNodePermissions(
  nodeId: string,
  payload: UpdateNodePermissionsPayload,
): Promise<NodePermissionsDetail> {
  const { data } = await api.put<NodePermissionsDetail>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/permisos`,
    payload,
  );
  return data;
}

// ==================== AUTORIDADES ====================

export async function listAutoridades(): Promise<RepositorioAutoridadesResponse> {
  const { data } = await api.get<RepositorioAutoridadesResponse>(
    "/repositorio/autoridades",
  );
  return data;
}

// ==================== PAPELERA ====================

export async function listPapelera(params?: {
  skipCount?: number;
  maxItems?: number;
}): Promise<DeletedNodeList> {
  const { data } = await api.get<DeletedNodeList>("/repositorio/papelera", {
    params,
  });
  return data;
}

export async function restoreDeletedNode(
  nodeId: string,
): Promise<RepoNodeItem> {
  const { data } = await api.post<RepoNodeItem>(
    `/repositorio/papelera/${encodeURIComponent(nodeId)}/restaurar`,
  );
  return data;
}

export async function purgeDeletedNode(nodeId: string): Promise<void> {
  await api.delete(`/repositorio/papelera/${encodeURIComponent(nodeId)}`);
}

// ==================== ESTADO DEL SISTEMA ====================

export async function getSistemaEstado(): Promise<RepositorioSistemaEstadoResponse> {
  const { data } = await api.get<RepositorioSistemaEstadoResponse>(
    "/repositorio/sistema/estado",
  );
  return data;
}
