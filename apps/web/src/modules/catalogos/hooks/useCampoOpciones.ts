import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteCampoOpcion,
  listCampoOpciones,
  saveCampoOpcion,
} from "../services/campo-opciones.service";
import type { SaveCampoOpcionPayload } from "../types/campo-opciones.types";

export const campoOpcionesKeys = {
  all: ["catalogos", "campo-opciones"] as const,
  list: (siteId?: string) =>
    ["catalogos", "campo-opciones", siteId ?? "global"] as const,
};

export function useCampoOpcionesQuery(siteId?: string, enabled = true) {
  return useQuery({
    queryKey: campoOpcionesKeys.list(siteId),
    queryFn: () => listCampoOpciones(siteId),
    enabled,
    staleTime: 60_000,
  });
}

export function useCampoOpcionesMutations() {
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: campoOpcionesKeys.all });

  return {
    save: useMutation({
      mutationFn: ({
        id,
        payload,
      }: {
        id?: string;
        payload: SaveCampoOpcionPayload;
      }) => saveCampoOpcion(payload, id),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: deleteCampoOpcion, onSuccess }),
  };
}

/** Opciones de todos los campos en todos los sitios. */
export function useTodasLasOpcionesQuery() {
  return useQuery({
    queryKey: [...campoOpcionesKeys.all, "todos"],
    queryFn: () => listCampoOpciones(undefined, true),
    staleTime: 60_000,
  });
}
