import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listParametrosRepositorio,
  type UpsertParametroPayload,
  upsertParametroRepositorio,
} from "../services/parametros-repositorio.service";

export const parametrosKeys = {
  all: ["catalogos", "parametros"] as const,
  list: (soloActivos = false) =>
    ["catalogos", "parametros", soloActivos] as const,
};

export function useParametrosRepositorioQuery(
  soloActivos = false,
  enabled = true,
) {
  return useQuery({
    queryKey: parametrosKeys.list(soloActivos),
    queryFn: () => listParametrosRepositorio(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}

export function useUpsertParametroMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertParametroPayload) =>
      upsertParametroRepositorio(payload),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: parametrosKeys.all }),
  });
}
