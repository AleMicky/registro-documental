import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addGrupoMiembros,
  createGrupo,
  deleteGrupo,
  getGrupoDetalle,
  listGrupos,
  removeGrupoMiembro,
  syncGrupoRoles,
  updateGrupo,
} from "../services/grupos.service";
import type {
  ListGruposParams,
  UpdateGrupoPayload,
} from "../types/grupos.types";
import { SEGURIDAD_KEYS } from "./seguridad.keys";

export function useGruposQuery(params: ListGruposParams = {}, enabled = true) {
  return useQuery({
    queryKey: [...SEGURIDAD_KEYS.grupos, params],
    queryFn: () => listGrupos(params),
    enabled,
  });
}

export function useGrupoDetalleQuery(groupId: string | null) {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.grupoDetalle(groupId ?? ""),
    queryFn: () => getGrupoDetalle(groupId!),
    enabled: Boolean(groupId),
  });
}

export function useCreateGrupoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGrupo,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.grupos });
    },
  });
}

export function useUpdateGrupoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateGrupoPayload;
    }) => updateGrupo(id, payload),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.grupos });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.grupoDetalle(variables.id),
      });
    },
  });
}

export function useSyncGrupoRolesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: string[] }) =>
      syncGrupoRoles(id, roles),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.grupos });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.grupoDetalle(variables.id),
      });
    },
  });
}

export function useAddGrupoMiembrosMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userIds }: { id: string; userIds: string[] }) =>
      addGrupoMiembros(id, userIds),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.grupoDetalle(variables.id),
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
    },
  });
}

export function useRemoveGrupoMiembroMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      removeGrupoMiembro(id, userId),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.grupoDetalle(variables.id),
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
    },
  });
}

export function useDeleteGrupoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteGrupo,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.grupos });
    },
  });
}
