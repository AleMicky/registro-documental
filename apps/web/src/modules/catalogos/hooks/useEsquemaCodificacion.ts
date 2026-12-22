import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEsquemaCodificacion,
  type CreateEsquemaCodificacionPayload,
  deleteEsquemaCodificacion,
  getEsquemaCodificacionActivo,
  listEsquemasCodificacion,
  setEsquemaCodificacionPredeterminado,
  type UpdateEsquemaCodificacionPayload,
  updateEsquemaCodificacion,
} from "../services/esquema-codificacion.service";

export const esquemaCodificacionKeys = {
  all: ["catalogos", "esquema-codificacion"] as const,
  activo: ["catalogos", "esquema-codificacion", "activo"] as const,
  list: (siteId?: string) =>
    ["catalogos", "esquema-codificacion", "list", siteId ?? "all"] as const,
};

export function useEsquemaCodificacionActivoQuery(enabled = true) {
  return useQuery({
    queryKey: esquemaCodificacionKeys.activo,
    queryFn: getEsquemaCodificacionActivo,
    enabled,
    staleTime: 60_000,
  });
}

export function useEsquemasCodificacionQuery(
  enabled = true,
  siteId?: string,
) {
  return useQuery({
    queryKey: esquemaCodificacionKeys.list(siteId),
    queryFn: () => listEsquemasCodificacion(siteId),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateEsquemaCodificacionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEsquemaCodificacionPayload) =>
      createEsquemaCodificacion(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: esquemaCodificacionKeys.all });
    },
  });
}

export function useUpdateEsquemaCodificacionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateEsquemaCodificacionPayload;
    }) => updateEsquemaCodificacion(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: esquemaCodificacionKeys.all });
      void qc.invalidateQueries({
        queryKey: ["documentos", "codificacion-preview-dinamico"],
      });
    },
  });
}

export function useSetEsquemaPredeterminadoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => setEsquemaCodificacionPredeterminado(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: esquemaCodificacionKeys.all });
      void qc.invalidateQueries({
        queryKey: ["documentos", "codificacion-preview-dinamico"],
      });
    },
  });
}

export function useDeleteEsquemaCodificacionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEsquemaCodificacion(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: esquemaCodificacionKeys.all });
    },
  });
}
