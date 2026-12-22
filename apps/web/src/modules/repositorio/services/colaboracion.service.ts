import { api } from "@/lib/api";
import type {
  RepoComment,
  RepoCommentList,
  RepoTag,
  RepoTagList,
} from "../types/colaboracion.types";

export async function listGlobalTags(params?: {
  skipCount?: number;
  maxItems?: number;
}): Promise<RepoTagList> {
  const { data } = await api.get<RepoTagList>("/repositorio/tags", { params });
  return data;
}

export async function updateGlobalTag(
  tagId: string,
  tag: string,
): Promise<RepoTag> {
  const { data } = await api.patch<RepoTag>(
    `/repositorio/tags/${encodeURIComponent(tagId)}`,
    { tag },
  );
  return data;
}

export async function listNodeTags(nodeId: string): Promise<RepoTagList> {
  const { data } = await api.get<RepoTagList>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/tags`,
  );
  return data;
}

export async function addNodeTag(nodeId: string, tag: string): Promise<RepoTag> {
  const { data } = await api.post<RepoTag>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/tags`,
    { tag },
  );
  return data;
}

export async function removeNodeTag(
  nodeId: string,
  tagId: string,
): Promise<void> {
  await api.delete(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/tags/${encodeURIComponent(tagId)}`,
  );
}

export async function listNodeComments(
  nodeId: string,
): Promise<RepoCommentList> {
  const { data } = await api.get<RepoCommentList>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/comentarios`,
  );
  return data;
}

export async function addNodeComment(
  nodeId: string,
  content: string,
): Promise<RepoComment> {
  const { data } = await api.post<RepoComment>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/comentarios`,
    { content },
  );
  return data;
}

export async function updateNodeComment(
  nodeId: string,
  commentId: string,
  content: string,
): Promise<RepoComment> {
  const { data } = await api.patch<RepoComment>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/comentarios/${encodeURIComponent(commentId)}`,
    { content },
  );
  return data;
}

export async function deleteNodeComment(
  nodeId: string,
  commentId: string,
): Promise<void> {
  await api.delete(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/comentarios/${encodeURIComponent(commentId)}`,
  );
}
