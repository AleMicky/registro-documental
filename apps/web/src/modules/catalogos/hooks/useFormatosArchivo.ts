import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFormato,
  deleteFormato,
  listFormatos,
  toggleFormatoActivo,
} from "../services/formatos-archivo.service";
import type { CreateFormatoArchivoPayload } from "../types/catalogos-maestros.types";

export const formatosKeys = {
  all: ["catalogos", "formatos"] as const,
  list: (soloActivos = false) =>
    ["catalogos", "formatos", soloActivos] as const,
};

export function useFormatosQuery(soloActivos = false, enabled = true) {
  return useQuery({
    queryKey: formatosKeys.list(soloActivos),
    queryFn: () => listFormatos(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}

export function useFormatosMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: formatosKeys.all });

  return {
    create: useMutation({
      mutationFn: (payload: CreateFormatoArchivoPayload) =>
        createFormato(payload),
      onSuccess: () => void invalidate(),
    }),
    toggle: useMutation({
      mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
        toggleFormatoActivo(id, activo),
      onSuccess: () => void invalidate(),
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteFormato(id),
      onSuccess: () => void invalidate(),
    }),
  };
}
