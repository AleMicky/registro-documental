import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { resincronizarDocumento } from "../services/documentos.service";
import { documentosKeys } from "./documentos.keys";

export function useResincronizarDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: resincronizarDocumento,
    onSuccess: async (documento) => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      if (documento.alfrescoSyncPendiente) {
        toast.error("Alfresco volvió a rechazar los metadatos");
      } else {
        toast.success("Metadatos sincronizados con Alfresco");
      }
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}
