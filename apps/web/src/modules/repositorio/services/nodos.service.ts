import { api } from "@/lib/api";
import type {
  NodePermissionsDetail,
  RepoNodeItem,
  RepoNodeList,
  UpdateNodePermissionsPayload,
} from "../types/nodos.types";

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
