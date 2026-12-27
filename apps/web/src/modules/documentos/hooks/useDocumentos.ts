import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  createDocumento,
  deleteDocumento,
  getDocumentoById,
  listDocumentos,
  updateDocumento,
} from "../services/documentos.service";
import type {
  Documento,
  ListDocumentosParams,
  UpdateDocumentoPayload,
} from "../types/documento.types";
import { documentosKeys } from "./documentos.keys";
import { avisarSyncPendiente } from "../utils/aviso-sincronizacion";

export function useDocumentosQuery(
  params: ListDocumentosParams,
  enabled = true,
) {
  return useQuery({
    queryKey: documentosKeys.list(params),
    queryFn: () => listDocumentos(params),
    // Sin esto, cada página o filtro vacía la lista y parece una recarga.
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useDocumentoQuery(
  id: string | null,
  initialData?: Documento,
) {
  return useQuery({
    queryKey: documentosKeys.detail(id),
    queryFn: () => getDocumentoById(id!),
    enabled: Boolean(id),
    initialData,
  });
}

export function useCreateDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDocumento,
    onSuccess: async (documento) => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      toast.success(
        "Documento registrado",
        "El archivo se subió correctamente.",
      );
      avisarSyncPendiente(documento);
    },
  });
}

export function useUpdateDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateDocumentoPayload;
    }) => updateDocumento(id, payload),
    onSuccess: async (documento) => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      toast.success("Ficha documental actualizada");
      avisarSyncPendiente(documento);
    },
  });
}

export function useDeleteDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteDocumento(id, false),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      toast.success("Documento eliminado");
    },
  });
}
