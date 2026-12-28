import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type CampoAmbito,
  createCampoDocumento,
  createCamposDocumentoLote,
  type CreateCampoDocumentoPayload,
  deleteCampoDocumento,
  listCamposDocumento,
  updateCampoDocumento,
  type UpdateCampoDocumentoPayload,
} from "../services/campos-documento.service";
import { campoOpcionesKeys } from "./useCampoOpciones";

export const camposDocumentoKeys = {
  all: ["catalogos", "campos-documento"] as const,
  list: (soloActivos = true, ambito?: CampoAmbito, siteId?: string) =>
    [
      ...camposDocumentoKeys.all,
      soloActivos,
      ambito ?? "ALL",
      siteId ?? "ALL",
    ] as const,
};

export function useCamposDocumentoQuery(
  soloActivos = true,
  enabled = true,
  ambito?: CampoAmbito,
  siteId?: string,
) {
  return useQuery({
    queryKey: camposDocumentoKeys.list(soloActivos, ambito, siteId),
    queryFn: () => listCamposDocumento(soloActivos, ambito, siteId),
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
    createLote: useMutation({
      mutationFn: createCamposDocumentoLote,
      // También si falla: parte del lote pudo quedar creada.
      onSettled: () => {
        void invalidate();
        void qc.invalidateQueries({ queryKey: campoOpcionesKeys.all });
      },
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
    remove: useMutation({
      mutationFn: (id: string) => deleteCampoDocumento(id),
      onSuccess: () => void invalidate(),
    }),
  };
}
