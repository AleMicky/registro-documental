import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ajustarContadorCorrelativo,
  createCorrelativoSerie,
  deleteCorrelativoSerie,
  listCorrelativosSeries,
  previewCorrelativo,
  updateCorrelativoSerie,
} from "../services/correlativos.service";
import type {
  AjustarContadorCorrelativoPayload,
  PreviewCorrelativoParams,
  UpdateCorrelativoSeriePayload,
} from "../types/correlativos.types";
import { catalogosKeys } from "./catalogos.keys";

export function useCorrelativosSeriesQuery(enabled = true) {
  return useQuery({
    queryKey: catalogosKeys.correlativos,
    queryFn: listCorrelativosSeries,
    enabled,
  });
}

export function usePreviewCorrelativoQuery(
  params: PreviewCorrelativoParams,
  enabled = true,
) {
  return useQuery({
    queryKey: catalogosKeys.correlativoPreview(params),
    queryFn: () => previewCorrelativo(params),
    enabled,
    staleTime: 10_000,
  });
}

export function useCreateCorrelativoSerieMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCorrelativoSerie,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogosKeys.correlativos });
    },
  });
}

export function useUpdateCorrelativoSerieMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateCorrelativoSeriePayload;
    }) => updateCorrelativoSerie(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogosKeys.correlativos });
    },
  });
}

export function useAjustarContadorCorrelativoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: AjustarContadorCorrelativoPayload;
    }) => ajustarContadorCorrelativo(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogosKeys.correlativos });
    },
  });
}

export function useDeleteCorrelativoSerieMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCorrelativoSerie,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogosKeys.correlativos });
    },
  });
}
