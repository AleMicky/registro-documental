import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getMisPermisos,
  inicializarRolesPermisosKeycloak,
} from "../services/permisos-granulares.service";

export const permisosGranularesKeys = {
  misPermisos: ["seguridad", "mis-permisos"] as const,
};

export function useMisPermisosQuery(enabled = true) {
  return useQuery({
    queryKey: permisosGranularesKeys.misPermisos,
    queryFn: getMisPermisos,
    enabled,
    staleTime: 60_000,
  });
}

export function useInicializarRolesKeycloakMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: inicializarRolesPermisosKeycloak,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["seguridad", "roles"] });
    },
  });
}
