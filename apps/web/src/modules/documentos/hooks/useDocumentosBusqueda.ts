import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { buscarDocumentos } from "../services/busqueda.service";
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
