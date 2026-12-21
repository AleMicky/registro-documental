import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  buscarDocumentos,
  catalogarDocumento,
  createDocumento,
  deleteDocumento,
  getDocumentoById,
  listDocumentos,
  listDocumentosByFolder,
  listDocumentoVersions,
  moverDocumento,
  updateDocumento,
  uploadDocumentoVersion,
} from "../services/documentos.service";
import type {
  BuscarDocumentosParams,
  CatalogarDocumentoPayload,
  Documento,
  ListDocumentosParams,
  MoveDocumentoPayload,
  UpdateDocumentoPayload,
  UploadVersionPayload,
} from "../types/documento.types";

export const DOCUMENTOS_QUERY_KEY = ["documentos"] as const;

export function useDocumentosQuery(params: ListDocumentosParams) {
  return useQuery({
    queryKey: [...DOCUMENTOS_QUERY_KEY, params],
    queryFn: () => listDocumentos(params),
  });
}

export function useDocumentoQuery(
  id: string | null,
  initialData?: Documento,
) {
  return useQuery({
    queryKey: [...DOCUMENTOS_QUERY_KEY, "detail", id],
    queryFn: () => getDocumentoById(id!),
    enabled: Boolean(id),
    initialData,
  });
}

export function useFolderDocumentosQuery(
  folderId: string | null,
  siteId?: string | null,
) {
  return useQuery({
    queryKey: [...DOCUMENTOS_QUERY_KEY, "by-folder", folderId, siteId ?? ""],
    queryFn: () => listDocumentosByFolder(folderId!, siteId),
    enabled: Boolean(folderId),
  });
}

export function useDocumentoVersionsQuery(documentoId: string | null) {
  return useQuery({
    queryKey: [...DOCUMENTOS_QUERY_KEY, documentoId, "versions"],
    queryFn: () => listDocumentoVersions(documentoId!),
    enabled: Boolean(documentoId),
  });
}

export function useCreateDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDocumento,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: DOCUMENTOS_QUERY_KEY });
      await queryClient.invalidateQueries({
        queryKey: ["catalogos", "correlativos"],
      });
      toast.success("Documento registrado", "El archivo se subió correctamente.");
    },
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
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: DOCUMENTOS_QUERY_KEY });
      toast.success("Nueva versión cargada");
    },
  });
}

export function useDeleteDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteDocumento(id, false),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: DOCUMENTOS_QUERY_KEY });
      toast.success("Documento eliminado");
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
      await queryClient.invalidateQueries({ queryKey: DOCUMENTOS_QUERY_KEY });
      toast.success("Ficha documental actualizada");
    },
  });
}

export function useCatalogarDocumentoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CatalogarDocumentoPayload) =>
      catalogarDocumento(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: DOCUMENTOS_QUERY_KEY });
      await queryClient.invalidateQueries({
        queryKey: ["catalogos", "correlativos"],
      });
      toast.success("Documento catalogado correctamente");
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
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: DOCUMENTOS_QUERY_KEY });
      toast.success("Documento movido correctamente");
    },
  });
}

export function useBuscarDocumentosQuery(
  params: BuscarDocumentosParams,
  enabled = true,
) {
  return useQuery({
    queryKey: [...DOCUMENTOS_QUERY_KEY, "buscar", params],
    queryFn: () => buscarDocumentos(params),
    enabled,
  });
}
