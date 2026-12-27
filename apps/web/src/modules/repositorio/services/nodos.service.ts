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

const PAGINA_HIJOS = 200;

/** Todos los hijos: la API entrega como máximo 200 por petición. */
export async function listAllRepoNodeChildren(
  nodeId: string,
  params?: { onlyFolders?: boolean },
): Promise<RepoNodeList> {
  let pagina = await listRepoNodeChildren(nodeId, {
    ...params,
    maxItems: PAGINA_HIJOS,
  });
  const items = [...pagina.items];

  for (
    let skip = PAGINA_HIJOS;
    pagina.pagination.hasMoreItems;
    skip += PAGINA_HIJOS
  ) {
    pagina = await listRepoNodeChildren(nodeId, {
      ...params,
      skipCount: skip,
      maxItems: PAGINA_HIJOS,
    });
    items.push(...pagina.items);
  }

  return {
    items,
    pagination: { ...pagina.pagination, skipCount: 0, count: items.length },
  };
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
