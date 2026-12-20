import { api } from "@/lib/api";
import type { RepoNodeItem } from "../types/nodos.types";
import type { DeletedNodeList } from "../types/papelera.types";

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
