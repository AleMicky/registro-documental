import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRol,
  deleteRol,
  getRolDetalle,
  listRoles,
  updateRol,
} from "../services/roles.service";
import type { ListRolesParams, UpdateRolPayload } from "../types/roles.types";
import { SEGURIDAD_KEYS } from "./seguridad.keys";

export function useRolesQuery(params: ListRolesParams = {}, enabled = true) {
  return useQuery({
    queryKey: [...SEGURIDAD_KEYS.roles, params],
    queryFn: () => listRoles(params),
    enabled,
  });
}

export function useRolDetalleQuery(roleName: string | null) {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.rolDetalle(roleName ?? ""),
    queryFn: () => getRolDetalle(roleName!),
    enabled: Boolean(roleName),
  });
}

export function useCreateRolMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createRol,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.roles });
    },
  });
}

export function useUpdateRolMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      name,
      payload,
    }: {
      name: string;
      payload: UpdateRolPayload;
    }) => updateRol(name, payload),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.roles });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.rolDetalle(variables.name),
      });
    },
  });
}

export function useDeleteRolMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteRol,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.roles });
    },
  });
}
