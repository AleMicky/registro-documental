import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addGrupoMiembros,
  createGrupo,
  createRol,
  createUsuario,
  deleteGrupo,
  deleteRol,
  deleteUsuario,
  getGrupoDetalle,
  getKeycloakHealth,
  getMiAcceso,
  getRolDetalle,
  getUsuarioDetalle,
  importarUsuariosAlfresco,
  listAlfrescoUsuariosParaImportar,
  listGrupos,
  listRoles,
  listUsuarios,
  removeGrupoMiembro,
  resetUsuarioPassword,
  syncGrupoRoles,
  syncUsuarioGrupos,
  syncUsuarioRoles,
  updateGrupo,
  updateRol,
  updateUsuario,
} from "../services/seguridad.service";
import type {
  ListGruposParams,
  ListRolesParams,
  ListUsuariosParams,
  ResetPasswordPayload,
  UpdateGrupoPayload,
  UpdateRolPayload,
  UpdateUsuarioPayload,
} from "../types/seguridad.types";

export const SEGURIDAD_KEYS = {
  all: ["seguridad"] as const,
  miAcceso: ["seguridad", "mi-acceso"] as const,
  health: ["seguridad", "health"] as const,
  usuarios: ["seguridad", "usuarios"] as const,
  usuarioDetalle: (id: string) => ["seguridad", "usuarios", id] as const,
  roles: ["seguridad", "roles"] as const,
  rolDetalle: (name: string) => ["seguridad", "roles", name] as const,
  grupos: ["seguridad", "grupos"] as const,
  grupoDetalle: (id: string) => ["seguridad", "grupos", id] as const,
  alfrescoImportPreview: ["seguridad", "alfresco", "usuarios"] as const,
};

export function useMiAccesoQuery() {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.miAcceso,
    queryFn: getMiAcceso,
    staleTime: 60_000,
  });
}

export function useKeycloakHealthQuery(enabled = true) {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.health,
    queryFn: getKeycloakHealth,
    enabled,
    staleTime: 30_000,
    retry: false,
  });
}

// ==================== USUARIOS ====================

export function useUsuariosQuery(params: ListUsuariosParams, enabled = true) {
  return useQuery({
    queryKey: [...SEGURIDAD_KEYS.usuarios, params],
    queryFn: () => listUsuarios(params),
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
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.usuarios });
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
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.usuarios });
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
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.usuarios });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.health });
    },
  });
}

// ==================== ROLES ====================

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

// ==================== GRUPOS ====================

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
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.usuarios });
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
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.usuarios });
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

// ==================== IMPORTACIÓN ALFRESCO ====================

export function useAlfrescoImportPreviewQuery(enabled = false) {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.alfrescoImportPreview,
    queryFn: listAlfrescoUsuariosParaImportar,
    enabled,
  });
}

export function useImportarUsuariosAlfrescoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: importarUsuariosAlfresco,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.usuarios });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.grupos });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.health });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.alfrescoImportPreview,
      });
    },
  });
}
