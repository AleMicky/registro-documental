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
  targetParentId?: string,
): Promise<RepoNodeItem> {
  const { data } = await api.post<RepoNodeItem>(
    `/repositorio/papelera/${encodeURIComponent(nodeId)}/restaurar`,
    targetParentId ? { targetParentId } : {},
  );
  return data;
}

export async function restoreDeletedNodesBatch(
  nodeIds: string[],
  targetParentId?: string,
): Promise<{ processed: number; failed: Array<{ nodeId: string; error: string }> }> {
  const { data } = await api.post<{
    processed: number;
    failed: Array<{ nodeId: string; error: string }>;
  }>("/repositorio/papelera/restaurar-lote", { nodeIds, targetParentId });
  return data;
}

export async function purgeDeletedNodesBatch(
  nodeIds: string[],
): Promise<{ processed: number; failed: Array<{ nodeId: string; error: string }> }> {
  const { data } = await api.post<{
    processed: number;
    failed: Array<{ nodeId: string; error: string }>;
  }>("/repositorio/papelera/purgar-lote", { nodeIds });
  return data;
}

export async function purgeDeletedNode(nodeId: string): Promise<void> {
  await api.delete(`/repositorio/papelera/${encodeURIComponent(nodeId)}`);
}
