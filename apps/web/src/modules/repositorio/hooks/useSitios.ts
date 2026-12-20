import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addSiteGroupMember,
  addSitePersonMember,
  createSitio,
  deleteSitio,
  getSitioDetalle,
  listSitios,
  removeSiteGroupMember,
  removeSitePersonMember,
  updateSiteGroupMemberRole,
  updateSitePersonMemberRole,
  updateSitio,
} from "../services/sitios.service";
import type {
  AlfrescoSiteRole,
  CreateSitioPayload,
  UpdateSitioPayload,
} from "../types/sitios.types";
import { repositorioKeys } from "./repositorio.keys";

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

export function useCreateSitioMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSitioPayload) => createSitio(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "sitios"],
      });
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
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "sitios"],
      });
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
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "sitios"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "papelera"],
      });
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
