import { api } from "@/lib/api";
import type { RepoSharedLink, RepoSharedLinkList } from "../types/busqueda.types";
import type { RepoNodeList } from "../types/nodos.types";

export async function searchRepoAfts(params: {
  query: string;
  nodeType?: string;
  aspect?: string;
  siteId?: string;
  skipCount?: number;
  maxItems?: number;
}): Promise<RepoNodeList> {
  const { data } = await api.get<RepoNodeList>("/repositorio/busqueda", {
    params,
  });
  return data;
}

export async function listSharedLinks(params?: {
  skipCount?: number;
  maxItems?: number;
}): Promise<RepoSharedLinkList> {
  const { data } = await api.get<RepoSharedLinkList>(
    "/repositorio/enlaces-compartidos",
    { params },
  );
  return data;
}

export async function createSharedLink(payload: {
  nodeId: string;
  expiresAt?: string;
}): Promise<RepoSharedLink> {
  const { data } = await api.post<RepoSharedLink>(
    "/repositorio/enlaces-compartidos",
    payload,
  );
  return data;
}

export async function deleteSharedLink(sharedId: string): Promise<void> {
  await api.delete(
    `/repositorio/enlaces-compartidos/${encodeURIComponent(sharedId)}`,
  );
}
