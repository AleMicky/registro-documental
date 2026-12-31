import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";
import {
  buscarDocumentos,
  listFragmentosBusqueda,
  contarBusqueda,
  listSitiosBusqueda,
  listValoresMetadato,
} from "../services/busqueda.service";
import type { BuscarDocumentosParams } from "../types/busqueda.types";
import { documentosKeys } from "./documentos.keys";

export function useBuscarDocumentosQuery(
  params: BuscarDocumentosParams,
  enabled = true,
) {
  return useQuery({
    queryKey: documentosKeys.buscar(params),
    queryFn: ({ signal }) => buscarDocumentos(params, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Llegan después de los resultados, para no retrasarlos. */
export function useFragmentosBusquedaQuery(q: string, nodos: string[]) {
  return useQuery({
    queryKey: documentosKeys.fragmentos(q, nodos),
    queryFn: ({ signal }) => listFragmentosBusqueda(q, nodos, signal),
    enabled: Boolean(q) && nodos.length > 0,
  });
}

/** Valores en uso de varios metadatos de tipo lista, por clave. */
export function useValoresMetadatosQueries(
  claves: string[],
): Record<string, string[]> {
  const queries = useQueries({
    queries: claves.map((clave) => ({
      queryKey: documentosKeys.valores(clave),
      queryFn: () => listValoresMetadato(clave),
      staleTime: 60_000,
    })),
  });
  return Object.fromEntries(claves.map((c, i) => [c, queries[i].data ?? []]));
}

/** Se vuelve a pedir al entrar por si cambió la configuración del sitio. */
export function useSitiosBusquedaQuery() {
  return useQuery({
    queryKey: documentosKeys.sitiosBusqueda,
    queryFn: listSitiosBusqueda,
    staleTime: 0,
  });
}

/** Cuántos documentos hay por opción de filtro con la búsqueda actual. */
export function useConteosBusquedaQuery(params: BuscarDocumentosParams) {
  return useQuery({
    queryKey: documentosKeys.conteos(params),
    queryFn: () => contarBusqueda(params),
    placeholderData: keepPreviousData,
  });
}
