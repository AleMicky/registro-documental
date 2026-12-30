import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";
import {
  buscarDocumentos,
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
    queryFn: () => buscarDocumentos(params),
    enabled,
    placeholderData: keepPreviousData,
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
