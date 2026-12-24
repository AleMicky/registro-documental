import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCampoAtributo,
  deleteCampoAtributo,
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
    createAtributo: useMutation({ mutationFn: createCampoAtributo, onSuccess }),
    removeAtributo: useMutation({ mutationFn: deleteCampoAtributo, onSuccess }),
  };
}
