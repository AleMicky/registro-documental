import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addSiteGroupMember,
  addSitePersonMember,
  createRepoFolder,
  createSitio,
  deleteRepoFolder,
  deleteSitio,
  getNodePermissions,
  getSistemaEstado,
  getSitioDetalle,
  listAutoridades,
  listPapelera,
  listRepoNodeChildren,
  listSitios,
  purgeDeletedNode,
  removeSiteGroupMember,
  removeSitePersonMember,
  restoreDeletedNode,
  updateNodePermissions,
  updateRepoFolder,
  updateSiteGroupMemberRole,
  updateSitePersonMemberRole,
  updateSitio,
} from "../services/repositorio.service";
import type {
  AlfrescoSiteRole,
  CreateSitioPayload,
  UpdateNodePermissionsPayload,
  UpdateSitioPayload,
} from "../types/repositorio.types";

export const repositorioKeys = {
  all: ["repositorio"] as const,
  sitios: (search?: string) => ["repositorio", "sitios", search ?? ""] as const,
  sitioDetalle: (siteId: string) => ["repositorio", "sitio", siteId] as const,
  children: (nodeId: string, onlyFolders = false) =>
    ["repositorio", "children", nodeId, onlyFolders] as const,
  permissions: (nodeId: string) => ["repositorio", "permissions", nodeId] as const,
  autoridades: ["repositorio", "autoridades"] as const,
  papelera: (skipCount: number, maxItems: number) =>
    ["repositorio", "papelera", skipCount, maxItems] as const,
  sistemaEstado: ["repositorio", "sistema-estado"] as const,
};

export function useSitiosQuery(search?: string, enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.sitios(search),
    queryFn: () => listSitios({ search: search?.trim() || undefined }),
    enabled,
  });
}

export function useSitioDetalleQuery(siteId: string | null) {
  return useQuery({
    queryKey: repositorioKeys.sitioDetalle(siteId ?? ""),
    queryFn: () => getSitioDetalle(siteId!),
    enabled: Boolean(siteId),
  });
}

export function useAutoridadesQuery(enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.autoridades,
    queryFn: listAutoridades,
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateSitioMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSitioPayload) => createSitio(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "sitios"] });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useUpdateSitioMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      siteId,
      payload,
    }: {
      siteId: string;
      payload: UpdateSitioPayload;
    }) => updateSitio(siteId, payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "sitios"] });
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioDetalle(vars.siteId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useDeleteSitioMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      siteId,
      permanent = false,
    }: {
      siteId: string;
      permanent?: boolean;
    }) => deleteSitio(siteId, permanent),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "sitios"] });
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "papelera"] });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useAddSiteGroupMemberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      siteId,
      groupId,
      role,
    }: {
      siteId: string;
      groupId: string;
      role: AlfrescoSiteRole;
    }) => addSiteGroupMember(siteId, { groupId, role }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioDetalle(vars.siteId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useUpdateSiteGroupMemberRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      siteId,
      groupId,
      role,
    }: {
      siteId: string;
      groupId: string;
      role: AlfrescoSiteRole;
    }) => updateSiteGroupMemberRole(siteId, groupId, role),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioDetalle(vars.siteId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useRemoveSiteGroupMemberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ siteId, groupId }: { siteId: string; groupId: string }) =>
      removeSiteGroupMember(siteId, groupId),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioDetalle(vars.siteId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useAddSitePersonMemberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      siteId,
      username,
      role,
    }: {
      siteId: string;
      username: string;
      role: AlfrescoSiteRole;
    }) => addSitePersonMember(siteId, { username, role }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioDetalle(vars.siteId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useUpdateSitePersonMemberRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      siteId,
      username,
      role,
    }: {
      siteId: string;
      username: string;
      role: AlfrescoSiteRole;
    }) => updateSitePersonMemberRole(siteId, username, role),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioDetalle(vars.siteId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useRemoveSitePersonMemberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ siteId, username }: { siteId: string; username: string }) =>
      removeSitePersonMember(siteId, username),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioDetalle(vars.siteId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useRepoChildrenQuery(
  nodeId: string | null,
  enabled = true,
  onlyFolders = true,
) {
  return useQuery({
    queryKey: repositorioKeys.children(nodeId ?? "", onlyFolders),
    queryFn: () => listRepoNodeChildren(nodeId!, { onlyFolders, maxItems: 200 }),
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
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "children"] });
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
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "children"] });
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "papelera"] });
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
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function usePapeleraQuery(skipCount = 0, maxItems = 50, enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.papelera(skipCount, maxItems),
    queryFn: () => listPapelera({ skipCount, maxItems }),
    enabled,
  });
}

export function useRestoreDeletedNodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nodeId: string) => restoreDeletedNode(nodeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "papelera"] });
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "children"] });
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "sitios"] });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function usePurgeDeletedNodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nodeId: string) => purgeDeletedNode(nodeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["repositorio", "papelera"] });
    },
  });
}

export function useSistemaEstadoQuery(enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.sistemaEstado,
    queryFn: getSistemaEstado,
    enabled,
    staleTime: 30_000,
  });
}
