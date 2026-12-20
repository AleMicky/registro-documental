import { api } from "@/lib/api";
import type {
  AlfrescoSiteRole,
  CreateSitioPayload,
  RepositorioSiteGroupMember,
  RepositorioSitePersonMember,
  RepositorioSitio,
  RepositorioSitioDetalle,
  RepositorioSitioList,
  UpdateSitioPayload,
} from "../types/sitios.types";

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
