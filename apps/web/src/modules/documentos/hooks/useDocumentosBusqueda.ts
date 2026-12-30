import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";
import {
  buscarDocumentos,
  listCamposDeFormulario,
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

/** Metadatos del formulario; se vuelve a pedir por si cambió el sitio. */
export function useCamposDeFormularioQuery() {
  return useQuery({
    queryKey: documentosKeys.camposFormulario,
    queryFn: listCamposDeFormulario,
    staleTime: 0,
  });
}
