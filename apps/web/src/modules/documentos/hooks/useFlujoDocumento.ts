import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ejecutarTransicionFlujo,
  listHistorialFlujo,
  listRevisionesDocumento,
  listTransicionesDisponibles,
} from "../services/flujo.service";
import type { EjecutarTransicionPayload } from "../types/flujo.types";
import { avisarSyncPendiente } from "../utils/aviso-sincronizacion";

export const flujoKeys = {
  transiciones: (documentoId: string) =>
    ["documentos", documentoId, "flujo", "transiciones"] as const,
  historial: (documentoId: string) =>
    ["documentos", documentoId, "flujo", "historial"] as const,
  revisiones: (documentoId: string) =>
    ["documentos", documentoId, "revisiones"] as const,
};

export function useTransicionesDocumentoQuery(
  documentoId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: flujoKeys.transiciones(documentoId ?? ""),
    queryFn: () => listTransicionesDisponibles(documentoId ?? ""),
    enabled: Boolean(documentoId) && enabled,
  });
}

export function useHistorialFlujoQuery(
  documentoId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: flujoKeys.historial(documentoId ?? ""),
    queryFn: () => listHistorialFlujo(documentoId ?? ""),
    enabled: Boolean(documentoId) && enabled,
  });
}

export function useRevisionesDocumentoQuery(
  documentoId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: flujoKeys.revisiones(documentoId ?? ""),
    queryFn: () => listRevisionesDocumento(documentoId ?? ""),
    enabled: Boolean(documentoId) && enabled,
  });
}

export function useEjecutarTransicionMutation(documentoId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: EjecutarTransicionPayload) =>
      ejecutarTransicionFlujo(documentoId, payload),
    onSuccess: (documento) => {
      avisarSyncPendiente(documento);
      void qc.invalidateQueries({ queryKey: ["documentos"] });
      void qc.invalidateQueries({ queryKey: flujoKeys.transiciones(documentoId) });
      void qc.invalidateQueries({ queryKey: flujoKeys.historial(documentoId) });
      void qc.invalidateQueries({ queryKey: flujoKeys.revisiones(documentoId) });
    },
  });
}
