import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type CampoAmbito,
  createCampoDocumento,
  type CreateCampoDocumentoPayload,
  deleteCampoDocumento,
  listCamposDocumento,
  syncCampoDocumentoToAlfresco,
  updateCampoDocumento,
  type UpdateCampoDocumentoPayload,
} from "../services/campos-documento.service";

export const camposDocumentoKeys = {
  all: ["catalogos", "campos-documento"] as const,
  list: (soloActivos = true, ambito?: CampoAmbito) =>
    ["catalogos", "campos-documento", soloActivos, ambito ?? "ALL"] as const,
};

export function useCamposDocumentoQuery(
  soloActivos = true,
  enabled = true,
  ambito?: CampoAmbito,
) {
  return useQuery({
    queryKey: camposDocumentoKeys.list(soloActivos, ambito),
    queryFn: () => listCamposDocumento(soloActivos, ambito),
    enabled,
    staleTime: 60_000,
  });
}

export function useCamposDocumentoMutations() {
  const qc = useQueryClient();
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: camposDocumentoKeys.all });

  return {
    create: useMutation({
      mutationFn: (payload: CreateCampoDocumentoPayload) =>
        createCampoDocumento(payload),
      onSuccess: () => void invalidate(),
    }),
    update: useMutation({
      mutationFn: ({
        id,
        payload,
      }: {
        id: string;
        payload: UpdateCampoDocumentoPayload;
      }) => updateCampoDocumento(id, payload),
      onSuccess: () => void invalidate(),
    }),
    syncAlfresco: useMutation({
      mutationFn: (id: string) => syncCampoDocumentoToAlfresco(id),
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteCampoDocumento(id),
      onSuccess: () => void invalidate(),
    }),
  };
}
