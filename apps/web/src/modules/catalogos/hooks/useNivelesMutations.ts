import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createNivelConfidencialidad,
  updateNivelConfidencialidad,
  type NivelConfidencialidadPayload,
} from "../services/niveles-confidencialidad.service";

export function useNivelesMutations() {
  const qc = useQueryClient();
  const invalidate = () =>
    qc.invalidateQueries({
      queryKey: ["catalogos", "niveles-confidencialidad"],
    });

  return {
    create: useMutation({
      mutationFn: createNivelConfidencialidad,
      onSuccess: () => void invalidate(),
    }),
    update: useMutation({
      mutationFn: ({
        id,
        ...payload
      }: Partial<NivelConfidencialidadPayload> & { id: string }) =>
        updateNivelConfidencialidad(id, payload),
      onSuccess: () => void invalidate(),
    }),
  };
}
