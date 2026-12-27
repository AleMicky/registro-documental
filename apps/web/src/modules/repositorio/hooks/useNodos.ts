import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRepoFolder,
  deleteRepoFolder,
  getNodePermissions,
  listAllRepoNodeChildren,
  updateNodePermissions,
  updateRepoFolder,
} from "../services/nodos.service";
import type { UpdateNodePermissionsPayload } from "../types/nodos.types";
import { repositorioKeys } from "./repositorio.keys";

export function useRepoChildrenQuery(
  nodeId: string | null,
  enabled = true,
  onlyFolders = true,
) {
  return useQuery({
    queryKey: repositorioKeys.children(nodeId ?? "", onlyFolders),
    queryFn: () => listAllRepoNodeChildren(nodeId!, { onlyFolders }),
    enabled: Boolean(nodeId) && enabled,
  });
}

export function useNodePermissionsQuery(nodeId: string | null) {
  return useQuery({
    queryKey: repositorioKeys.permissions(nodeId ?? ""),
    queryFn: () => getNodePermissions(nodeId!),
    enabled: Boolean(nodeId),
  });
}

export function useCreateRepoFolderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      parentId: string;
      name: string;
      title?: string;
      description?: string;
    }) => createRepoFolder(payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.children(vars.parentId, true),
      });
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.children(vars.parentId, false),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useUpdateRepoFolderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      folderId,
      payload,
    }: {
      folderId: string;
      payload: { name?: string; title?: string; description?: string };
    }) => updateRepoFolder(folderId, payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "children"],
      });
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.permissions(vars.folderId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useDeleteRepoFolderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      folderId,
      permanent = false,
    }: {
      folderId: string;
      permanent?: boolean;
    }) => deleteRepoFolder(folderId, permanent),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "children"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "papelera"],
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useUpdateNodePermissionsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      payload,
    }: {
      nodeId: string;
      payload: UpdateNodePermissionsPayload;
    }) => updateNodePermissions(nodeId, payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.permissions(vars.nodeId),
      });
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "children"],
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}
