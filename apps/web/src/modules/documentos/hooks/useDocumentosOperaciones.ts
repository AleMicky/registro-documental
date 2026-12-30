import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { alfrescoSpaceKeys } from "@/modules/alfresco";
import { toast } from "@/lib/toast";
import {
  catalogarDocumento,
  listDocumentosByFolder,
  moverDocumento,
} from "../services/operaciones.service";
import type {
  CatalogarDocumentoPayload,
  MoveDocumentoPayload,
} from "../types/operaciones.types";
import { documentosKeys } from "./documentos.keys";
import { avisarSyncPendiente } from "../utils/aviso-sincronizacion";

export function useFolderDocumentosQuery(
  folderId: string | null,
  siteId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: documentosKeys.byFolder(folderId, siteId),
    queryFn: () => listDocumentosByFolder(folderId!, siteId),
    enabled: Boolean(folderId) && enabled,
  });
}

export function useCatalogarDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CatalogarDocumentoPayload) =>
      catalogarDocumento(payload),
    onSuccess: async (documento) => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      toast.success("Documento catalogado correctamente");
      avisarSyncPendiente(documento);
    },
  });
}

export function useMoveDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: MoveDocumentoPayload;
    }) => moverDocumento(id, payload),
    onSuccess: async (documento) => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      // Cambian la ubicación del archivo y la fecha de ambas carpetas.
      void queryClient.invalidateQueries({ queryKey: alfrescoSpaceKeys.all });
      toast.success("Documento movido correctamente");
      avisarSyncPendiente(documento);
    },
  });
}
