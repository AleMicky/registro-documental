import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createTipoDocumental,
  deleteTipoDocumental,
  getRetencionAlertas,
  listTiposDocumentales,
  updateTipoDocumental,
} from "../services/tipos-documentales.service";
import type { UpdateTipoDocumentalPayload } from "../types/tipos-documentales.types";
import { catalogosKeys } from "./catalogos.keys";

export function useTiposDocumentalesQuery(
  soloActivos = false,
  enabled = true,
  siteId?: string,
) {
  return useQuery({
    queryKey: catalogosKeys.tipos(soloActivos, siteId),
    queryFn: () => listTiposDocumentales(soloActivos, siteId),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateTipoDocumentalMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createTipoDocumental,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "tipos"] });
      void qc.invalidateQueries({ queryKey: catalogosKeys.retencionAlertas });
    },
  });
}

export function useUpdateTipoDocumentalMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateTipoDocumentalPayload;
    }) => updateTipoDocumental(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "tipos"] });
      void qc.invalidateQueries({ queryKey: catalogosKeys.retencionAlertas });
    },
  });
}

export function useDeleteTipoDocumentalMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTipoDocumental,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "tipos"] });
      void qc.invalidateQueries({ queryKey: catalogosKeys.retencionAlertas });
    },
  });
}

export function useRetencionAlertasQuery(enabled = true) {
  return useQuery({
    queryKey: catalogosKeys.retencionAlertas,
    queryFn: getRetencionAlertas,
    enabled,
  });
}
