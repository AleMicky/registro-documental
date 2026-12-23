import { useUsuariosTabState } from "@/modules/seguridad/hooks/usuarios-tab/useUsuariosTabState";

export function useUsuariosTabEffects(
  m0: ReturnType<typeof useUsuariosTabState>,
) {
  const { search, statusFilter } = m0;
  const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "ALL";

  return { hasActiveFilters };
}
