import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { esquemaCodificacionKeys } from "@/modules/catalogos/hooks/useEsquemaCodificacion";
import {
  createSitioFormatoCodigo,
  getSitioConfig,
  listSitioCorrelativos,
  resetSitioConfig,
  upsertSitioConfig,
} from "../services/sitio-config.service";
import type { UpsertSitioConfigPayload } from "../types/sitio-config.types";
import { repositorioKeys } from "./repositorio.keys";

export function useSitioConfigQuery(siteId: string | null, enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.sitioConfig(siteId ?? ""),
    queryFn: () => getSitioConfig(siteId!),
    enabled: enabled && Boolean(siteId),
  });
}

export function useSitioCorrelativosQuery(
  siteId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: repositorioKeys.sitioCorrelativos(siteId ?? ""),
    queryFn: () => listSitioCorrelativos(siteId!),
    enabled: enabled && Boolean(siteId),
  });
}

export function useUpsertSitioConfigMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      siteId,
      payload,
    }: {
      siteId: string;
      payload: UpsertSitioConfigPayload;
    }) => upsertSitioConfig(siteId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioConfig(variables.siteId),
      });
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioCorrelativos(variables.siteId),
      });
    },
  });
}

export function useResetSitioConfigMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (siteId: string) => resetSitioConfig(siteId),
    onSuccess: (_data, siteId) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioConfig(siteId),
      });
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.sitioCorrelativos(siteId),
      });
    },
  });
}

export function useCreateSitioFormatoCodigoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (siteId: string) => createSitioFormatoCodigo(siteId),
    onSuccess: async (_data, siteId) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: esquemaCodificacionKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: repositorioKeys.sitioConfig(siteId),
        }),
        queryClient.invalidateQueries({
          queryKey: repositorioKeys.sitioCorrelativos(siteId),
        }),
        queryClient.invalidateQueries({
          queryKey: ["documentos", "codificacion-preview-dinamico"],
        }),
      ]);
    },
  });
}
