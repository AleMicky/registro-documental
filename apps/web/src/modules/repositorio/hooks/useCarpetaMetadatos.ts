import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteCarpetaMetadatosConfig,
  getCarpetaMetadatosDetalle,
  getCarpetaMetadatosEfectiva,
  updateCarpetaAlfrescoMetadatos,
  upsertCarpetaMetadatosConfig,
} from "../services/carpeta-metadatos.service";
import type {
  UpdateCarpetaAlfrescoMetadatosPayload,
  UpsertCarpetaMetadatosConfigPayload,
} from "../types/carpeta-metadatos.types";
import { repositorioKeys } from "./repositorio.keys";

export function useCarpetaMetadatosDetalleQuery(
  nodeId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: repositorioKeys.folderMetadata(nodeId ?? ""),
    queryFn: () => getCarpetaMetadatosDetalle(nodeId!),
    enabled: Boolean(nodeId) && enabled,
  });
}

export function useCarpetaMetadatosEfectivaQuery(
  nodeId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: repositorioKeys.folderEffectiveMetadata(nodeId ?? ""),
    queryFn: () => getCarpetaMetadatosEfectiva(nodeId!),
    enabled: Boolean(nodeId) && enabled,
    staleTime: 60_000,
  });
}

export function useUpdateCarpetaAlfrescoMetadatosMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      payload,
    }: {
      nodeId: string;
      payload: UpdateCarpetaAlfrescoMetadatosPayload;
    }) => updateCarpetaAlfrescoMetadatos(nodeId, payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.folderMetadata(vars.nodeId),
      });
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.permissions(vars.nodeId),
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}

export function useUpsertCarpetaMetadatosConfigMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      nodeId,
      payload,
    }: {
      nodeId: string;
      payload: UpsertCarpetaMetadatosConfigPayload;
    }) => upsertCarpetaMetadatosConfig(nodeId, payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.folderMetadata(vars.nodeId),
      });
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "folder-effective-metadata"],
      });
    },
  });
}

export function useDeleteCarpetaMetadatosConfigMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nodeId: string) => deleteCarpetaMetadatosConfig(nodeId),
    onSuccess: (_data, nodeId) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.folderMetadata(nodeId),
      });
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "folder-effective-metadata"],
      });
    },
  });
}
