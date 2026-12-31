import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  listDocumentoVersions,
  restaurarDocumentoVersion,
  uploadDocumentoVersion,
} from "../services/versiones.service";
import type { UploadVersionPayload } from "../types/versiones.types";
import { documentosKeys } from "./documentos.keys";
import { avisarSyncPendiente } from "../utils/aviso-sincronizacion";

export function useDocumentoVersionsQuery(documentoId: string | null) {
  return useQuery({
    queryKey: documentosKeys.versions(documentoId),
    queryFn: () => listDocumentoVersions(documentoId!),
    enabled: Boolean(documentoId),
  });
}

export function useUploadDocumentoVersionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UploadVersionPayload;
    }) => uploadDocumentoVersion(id, payload),
    onSuccess: async (documento) => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      toast.success("Nueva versión cargada");
      avisarSyncPendiente(documento);
    },
  });
}

export function useRestaurarDocumentoVersionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      versionId,
      motivo,
    }: {
      id: string;
      versionId: string;
      motivo: string;
    }) => restaurarDocumentoVersion(id, versionId, motivo),
    onSuccess: async (documento, { versionId }) => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      toast.success(
        `Versión ${versionId} restaurada`,
        `Ahora es la versión ${documento.versionLabel}.`,
      );
      avisarSyncPendiente(documento);
    },
  });
}
