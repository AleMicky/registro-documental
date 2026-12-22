import { useQuery } from "@tanstack/react-query";
import type { Expediente } from "../types/expediente.types";

const EMPTY_EXPEDIENTES = {
  data: [] as Expediente[],
  meta: {
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 0,
  },
};

export const EXPEDIENTES_QUERY_KEY = ["expedientes"] as const;

// Módulo de Expedientes pausado hasta integración con Flowable (ver docs/PENDIENTES.md)
export function useExpedientesSelectorQuery(_enabled = false) {
  return useQuery({
    queryKey: [...EXPEDIENTES_QUERY_KEY, "selector"],
    queryFn: async () => EMPTY_EXPEDIENTES,
    initialData: EMPTY_EXPEDIENTES,
    enabled: false,
  });
}
