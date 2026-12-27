import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  clearRequireUsuarioTwoFactor,
  createUsuario,
  deleteUsuario,
  getUsuarioDetalle,
  getUsuarioTwoFactorStatus,
  listUsuarios,
  requireUsuarioTwoFactor,
  resetUsuarioPassword,
  resetUsuarioTwoFactor,
  syncUsuarioGrupos,
  syncUsuarioRoles,
  updateUsuario,
} from "../services/usuarios.service";
import type {
  ListUsuariosParams,
  ResetPasswordPayload,
  UpdateUsuarioPayload,
} from "../types/usuarios.types";
import { SEGURIDAD_KEYS } from "./seguridad.keys";

export function useUsuariosQuery(params: ListUsuariosParams, enabled = true) {
  return useQuery({
    queryKey: [...SEGURIDAD_KEYS.usuarios, params],
    queryFn: () => listUsuarios(params),
    // Sin esto, cada página o filtro vacía la lista y parece una recarga.
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useUsuarioDetalleQuery(userId: string | null) {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.usuarioDetalle(userId ?? ""),
    queryFn: () => getUsuarioDetalle(userId!),
    enabled: Boolean(userId),
  });
}

export function useCreateUsuarioMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUsuario,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.health });
    },
  });
}

export function useUpdateUsuarioMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateUsuarioPayload;
    }) => updateUsuario(id, payload),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarioDetalle(variables.id),
      });
    },
  });
}

export function useResetUsuarioPasswordMutation() {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ResetPasswordPayload;
    }) => resetUsuarioPassword(id, payload),
  });
}

export function useUsuarioTwoFactorQuery(userId: string | null) {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.usuarioTwoFactor(userId ?? ""),
    queryFn: () => getUsuarioTwoFactorStatus(userId!),
    enabled: Boolean(userId),
  });
}

export function useRequireUsuarioTwoFactorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => requireUsuarioTwoFactor(id),
    onSuccess: async (_, id) => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarioTwoFactor(id),
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.miTwoFactor,
      });
    },
  });
}

export function useClearRequireUsuarioTwoFactorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => clearRequireUsuarioTwoFactor(id),
    onSuccess: async (_, id) => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarioTwoFactor(id),
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.miTwoFactor,
      });
    },
  });
}

export function useResetUsuarioTwoFactorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      requireSetup,
    }: {
      id: string;
      requireSetup?: boolean;
    }) => resetUsuarioTwoFactor(id, requireSetup),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarioTwoFactor(variables.id),
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.miTwoFactor,
      });
    },
  });
}

export function useSyncUsuarioRolesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: string[] }) =>
      syncUsuarioRoles(id, roles),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarioDetalle(variables.id),
      });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.roles });
    },
  });
}

export function useSyncUsuarioGruposMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, groupIds }: { id: string; groupIds: string[] }) =>
      syncUsuarioGrupos(id, groupIds),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarioDetalle(variables.id),
      });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.grupos });
    },
  });
}

export function useDeleteUsuarioMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteUsuario,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.health });
    },
  });
}
