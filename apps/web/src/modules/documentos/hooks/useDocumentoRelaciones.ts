import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  crearRelacion,
  eliminarRelacion,
  listRelaciones,
  listTiposRelacion,
  sincronizarRelacion,
} from "../services/relaciones.service";
import type { CrearRelacionPayload } from "../types/relaciones.types";
import { documentosKeys } from "./documentos.keys";

export function useTiposRelacionQuery() {
  return useQuery({
    queryKey: documentosKeys.tiposRelacion,
    queryFn: listTiposRelacion,
  });
}

export function useRelacionesQuery(documentoId: string) {
  return useQuery({
    queryKey: documentosKeys.relaciones(documentoId),
    queryFn: () => listRelaciones(documentoId),
  });
}

/** Una relación se ve desde los dos extremos: se invalidan ambos. */
function useInvalidarRelaciones() {
  const qc = useQueryClient();
  return () =>
    qc.invalidateQueries({
      predicate: (query) => query.queryKey.includes("relaciones"),
    });
}

export function useCrearRelacionMutation(documentoId: string) {
  const invalidar = useInvalidarRelaciones();
  return useMutation({
    mutationFn: (payload: CrearRelacionPayload) =>
      crearRelacion(documentoId, payload),
    onSuccess: () => void invalidar(),
  });
}

export function useSincronizarRelacionMutation(documentoId: string) {
  const invalidar = useInvalidarRelaciones();
  return useMutation({
    mutationFn: (relacionId: string) =>
      sincronizarRelacion(documentoId, relacionId),
    onSuccess: () => void invalidar(),
  });
}

export function useEliminarRelacionMutation(documentoId: string) {
  const invalidar = useInvalidarRelaciones();
  return useMutation({
    mutationFn: (relacionId: string) =>
      eliminarRelacion(documentoId, relacionId),
    onSuccess: () => void invalidar(),
  });
}
