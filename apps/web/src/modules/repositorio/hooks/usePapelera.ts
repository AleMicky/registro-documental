import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listPapelera,
  purgeDeletedNode,
  restoreDeletedNode,
} from "../services/papelera.service";
import { repositorioKeys } from "./repositorio.keys";

export function usePapeleraQuery(skipCount = 0, maxItems = 50, enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.papelera(skipCount, maxItems),
    queryFn: () => listPapelera({ skipCount, maxItems }),
    enabled,
  });
}

export function useRestoreDeletedNodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nodeId: string) => restoreDeletedNode(nodeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "papelera"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "children"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "sitios"],
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function usePurgeDeletedNodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nodeId: string) => purgeDeletedNode(nodeId),
    onSuccess: () => {
      // Purgar un sitio borra también catálogos, documentos y proyectos.
      void queryClient.invalidateQueries();
    },
  });
}
