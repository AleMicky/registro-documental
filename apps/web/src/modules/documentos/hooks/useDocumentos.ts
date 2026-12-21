import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

export function useDocumentosQuery(
  params: ListDocumentosParams,
  enabled = true,
) {
  return useQuery({
    queryKey: documentosKeys.list(params),
    queryFn: () => listDocumentos(params),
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
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      await queryClient.invalidateQueries({
        queryKey: ["catalogos", "correlativos"],
      });
      toast.success(
        "Documento registrado",
        "El archivo se subió correctamente.",
      );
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
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
      toast.success("Ficha documental actualizada");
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
