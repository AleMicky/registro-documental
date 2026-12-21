import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createMetadatoCampo,
  deleteMetadatoCampo,
  listMetadatosCampos,
  updateMetadatoCampo,
} from "../services/metadatos.service";
import type {
  ListMetadatosCamposParams,
  UpdateMetadatoCampoPayload,
} from "../types/metadatos.types";
import { catalogosKeys } from "./catalogos.keys";

export function useMetadatosCamposQuery(
  params: ListMetadatosCamposParams = {},
  enabled = true,
) {
  return useQuery({
    queryKey: catalogosKeys.metadatos(params),
    queryFn: () => listMetadatosCampos(params),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateMetadatoCampoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMetadatoCampo,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "metadatos"] });
    },
  });
}

export function useUpdateMetadatoCampoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateMetadatoCampoPayload;
    }) => updateMetadatoCampo(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "metadatos"] });
    },
  });
}

export function useDeleteMetadatoCampoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMetadatoCampo,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "metadatos"] });
    },
  });
}
