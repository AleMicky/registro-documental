import { writeBusquedaSearch } from "@/modules/busqueda/constants/busqueda-url";
import { DEFAULT_BUSQUEDA_FORM_VALUES } from "@/modules/busqueda/constants/busqueda.constants";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";

/** Enlace a la búsqueda global con los filtros ya aplicados. */
export function busquedaHref(
  filtros: Partial<BuscarDocumentosFormValues> = {},
): string {
  const search = writeBusquedaSearch(
    { ...DEFAULT_BUSQUEDA_FORM_VALUES, ...filtros },
    { page: 1, limit: 25 },
  );
  return `/buscar?${search.toString()}`;
}
