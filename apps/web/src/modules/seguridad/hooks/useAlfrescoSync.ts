import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ejecutarReconciliacion,
  getReconciliacionPreview,
  importarUsuariosAlfresco,
  listAlfrescoUsuariosParaImportar,
} from "../services/alfresco-sync.service";
import { SEGURIDAD_KEYS } from "./seguridad.keys";

export function useAlfrescoImportPreviewQuery(enabled = false) {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.alfrescoImportPreview,
    queryFn: listAlfrescoUsuariosParaImportar,
    enabled,
  });
}

export function useImportarUsuariosAlfrescoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: importarUsuariosAlfresco,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.usuarios,
      });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.grupos });
      await queryClient.invalidateQueries({ queryKey: SEGURIDAD_KEYS.health });
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.alfrescoImportPreview,
      });
    },
  });
}

export function useReconciliacionQuery() {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.reconciliacion,
    queryFn: getReconciliacionPreview,
  });
}

export function useEjecutarReconciliacionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ejecutarReconciliacion,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: SEGURIDAD_KEYS.reconciliacion,
      });
      await queryClient.invalidateQueries({
        queryKey: ["repositorio", "autoridades"],
      });
    },
  });
}
