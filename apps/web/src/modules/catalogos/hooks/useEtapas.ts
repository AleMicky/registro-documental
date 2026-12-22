import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEtapa,
  deleteEtapa,
  listEtapas,
  toggleEtapaActivo,
} from "../services/etapas.service";
import type { CreateEtapaPayload } from "../types/catalogos-maestros.types";

export const etapasKeys = {
  all: ["catalogos", "etapas"] as const,
  list: (soloActivos = false, siteId?: string) =>
    ["catalogos", "etapas", soloActivos, siteId ?? "all"] as const,
};

export function useEtapasQuery(
  soloActivos = false,
  enabled = true,
  siteId?: string,
) {
  return useQuery({
    queryKey: etapasKeys.list(soloActivos, siteId),
    queryFn: () => listEtapas(soloActivos, siteId),
    enabled,
    staleTime: 60_000,
  });
}

export function useEtapasMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: etapasKeys.all });

  return {
    create: useMutation({
      mutationFn: (payload: CreateEtapaPayload) => createEtapa(payload),
      onSuccess: () => void invalidate(),
    }),
    toggle: useMutation({
      mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
        toggleEtapaActivo(id, activo),
      onSuccess: () => void invalidate(),
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteEtapa(id),
      onSuccess: () => void invalidate(),
    }),
  };
}
