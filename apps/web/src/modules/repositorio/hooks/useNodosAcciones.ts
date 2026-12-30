import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  copyRepoNode,
  createRepoNodeRendition,
  deleteRepoNodeVersion,
  getRepoNodeDetail,
  listRepoNodeRenditions,
  listRepoNodeVersions,
  lockRepoNode,
  moveRepoNode,
  revertRepoNodeVersion,
  unlockRepoNode,
} from "../services/nodos-acciones.service";
import type {
  AlfrescoLockLifetime,
  AlfrescoLockType,
} from "../types/nodos-acciones.types";
import { repositorioKeys } from "./repositorio.keys";

export function useRepoNodeDetailQuery(nodeId: string | null) {
  return useQuery({
    queryKey: repositorioKeys.nodeDetail(nodeId ?? ""),
    queryFn: () => getRepoNodeDetail(nodeId!),
    enabled: Boolean(nodeId),
  });
}

export function useRepoNodeVersionsQuery(nodeId: string | null) {
  return useQuery({
    queryKey: repositorioKeys.nodeVersions(nodeId ?? ""),
    queryFn: () => listRepoNodeVersions(nodeId!),
    enabled: Boolean(nodeId),
  });
}

export function useRepoNodeRenditionsQuery(nodeId: string | null) {
  return useQuery({
    queryKey: repositorioKeys.nodeRenditions(nodeId ?? ""),
    queryFn: () => listRepoNodeRenditions(nodeId!),
    enabled: Boolean(nodeId),
  });
}

export function useMoveRepoNodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      targetParentId,
      name,
    }: {
      nodeId: string;
      targetParentId: string;
      name?: string;
    }) => moveRepoNode(nodeId, { targetParentId, name }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: repositorioKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useCopyRepoNodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      targetParentId,
      name,
    }: {
      nodeId: string;
      targetParentId: string;
      name?: string;
    }) => copyRepoNode(nodeId, { targetParentId, name }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: repositorioKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useLockRepoNodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      type,
      lifetime,
    }: {
      nodeId: string;
      type?: AlfrescoLockType;
      lifetime?: AlfrescoLockLifetime;
    }) => lockRepoNode(nodeId, { type, lifetime }),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeDetail(variables.nodeId),
      });
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "children"] });
    },
  });
}

export function useUnlockRepoNodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nodeId: string) => unlockRepoNode(nodeId),
    onSuccess: (_, nodeId) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeDetail(nodeId),
      });
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "children"] });
    },
  });
}

export function useRevertVersionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      versionId,
      majorVersion,
      comment,
    }: {
      nodeId: string;
      versionId: string;
      majorVersion?: boolean;
      comment?: string;
    }) => revertRepoNodeVersion(nodeId, versionId, { majorVersion, comment }),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeVersions(variables.nodeId),
      });
    },
  });
}

export function useDeleteVersionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      versionId,
    }: {
      nodeId: string;
      versionId: string;
    }) => deleteRepoNodeVersion(nodeId, versionId),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeVersions(variables.nodeId),
      });
    },
  });
}

export function useCreateRenditionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      renditionId,
    }: {
      nodeId: string;
      renditionId: string;
    }) => createRepoNodeRendition(nodeId, renditionId),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.nodeRenditions(variables.nodeId),
      });
    },
  });
}
