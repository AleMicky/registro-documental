import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addNodeComment,
  addNodeTag,
  deleteNodeComment,
  listGlobalTags,
  listNodeComments,
  listNodeTags,
  removeNodeTag,
  updateGlobalTag,
  updateNodeComment,
} from "../services/colaboracion.service";
import { repositorioKeys } from "./repositorio.keys";

export function useGlobalTagsQuery(skipCount = 0, maxItems = 100, enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.tags(skipCount, maxItems),
    queryFn: () => listGlobalTags({ skipCount, maxItems }),
    enabled,
  });
}

export function useUpdateGlobalTagMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tagId, tag }: { tagId: string; tag: string }) =>
      updateGlobalTag(tagId, tag),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "tags"] });
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "node-tags"],
      });
    },
  });
}

export function useNodeTagsQuery(nodeId: string | null) {
  return useQuery({
    queryKey: repositorioKeys.nodeTags(nodeId ?? ""),
    queryFn: () => listNodeTags(nodeId!),
    enabled: Boolean(nodeId),
  });
}

export function useAddNodeTagMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ nodeId, tag }: { nodeId: string; tag: string }) =>
      addNodeTag(nodeId, tag),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeTags(variables.nodeId),
      });
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "tags"] });
    },
  });
}

export function useRemoveNodeTagMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ nodeId, tagId }: { nodeId: string; tagId: string }) =>
      removeNodeTag(nodeId, tagId),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeTags(variables.nodeId),
      });
    },
  });
}

export function useNodeCommentsQuery(nodeId: string | null) {
  return useQuery({
    queryKey: repositorioKeys.nodeComments(nodeId ?? ""),
    queryFn: () => listNodeComments(nodeId!),
    enabled: Boolean(nodeId),
  });
}

export function useAddNodeCommentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ nodeId, content }: { nodeId: string; content: string }) =>
      addNodeComment(nodeId, content),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeComments(variables.nodeId),
      });
    },
  });
}

export function useUpdateNodeCommentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      commentId,
      content,
    }: {
      nodeId: string;
      commentId: string;
      content: string;
    }) => updateNodeComment(nodeId, commentId, content),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeComments(variables.nodeId),
      });
    },
  });
}

export function useDeleteNodeCommentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      commentId,
    }: {
      nodeId: string;
      commentId: string;
    }) => deleteNodeComment(nodeId, commentId),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeComments(variables.nodeId),
      });
    },
  });
}
