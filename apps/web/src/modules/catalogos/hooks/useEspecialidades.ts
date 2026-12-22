import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEspecialidad,
  deleteEspecialidad,
  listEspecialidades,
  toggleEspecialidadActivo,
} from "../services/especialidades.service";
import type { CreateEspecialidadPayload } from "../types/catalogos-maestros.types";

export const especialidadesKeys = {
  all: ["catalogos", "especialidades"] as const,
  list: (soloActivos = false) =>
    ["catalogos", "especialidades", soloActivos] as const,
};

export function useEspecialidadesQuery(soloActivos = false, enabled = true) {
  return useQuery({
    queryKey: especialidadesKeys.list(soloActivos),
    queryFn: () => listEspecialidades(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}

export function useEspecialidadesMutations() {
  const qc = useQueryClient();
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: especialidadesKeys.all });

  return {
    create: useMutation({
      mutationFn: (payload: CreateEspecialidadPayload) =>
        createEspecialidad(payload),
      onSuccess: () => void invalidate(),
    }),
    toggle: useMutation({
      mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
        toggleEspecialidadActivo(id, activo),
      onSuccess: () => void invalidate(),
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteEspecialidad(id),
      onSuccess: () => void invalidate(),
    }),
  };
}
