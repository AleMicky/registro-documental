import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  aprobarPalabraClave,
  createPalabraClave,
  deletePalabraClave,
  listPalabrasClave,
} from "../services/palabras-clave.service";
import type { CreatePalabraClavePayload } from "../types/catalogos-maestros.types";

export const palabrasClaveKeys = {
  all: ["catalogos", "palabras-clave"] as const,
  list: (soloActivos = false) =>
    ["catalogos", "palabras-clave", soloActivos] as const,
};

export function usePalabrasClaveQuery(soloActivos = false, enabled = true) {
  return useQuery({
    queryKey: palabrasClaveKeys.list(soloActivos),
    queryFn: () => listPalabrasClave(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}

export function usePalabrasClaveMutations() {
  const qc = useQueryClient();
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: palabrasClaveKeys.all });

  return {
    create: useMutation({
      mutationFn: (payload: CreatePalabraClavePayload) =>
        createPalabraClave(payload),
      onSuccess: () => void invalidate(),
    }),
    aprobar: useMutation({
      mutationFn: (id: string) => aprobarPalabraClave(id),
      onSuccess: () => void invalidate(),
    }),
    remove: useMutation({
      mutationFn: (id: string) => deletePalabraClave(id),
      onSuccess: () => void invalidate(),
    }),
  };
}
