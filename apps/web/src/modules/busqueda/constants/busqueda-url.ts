import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import {
  buildBusquedaParams,
  DEFAULT_BUSQUEDA_FORM_VALUES,
} from "./busqueda.constants";

export const PAGE_SIZE_OPTIONS = [10, 15, 25, 50];
const DEFAULT_LIMIT = 25;

export function readBusquedaValues(
  search: URLSearchParams,
): BuscarDocumentosFormValues {
  const values = { ...DEFAULT_BUSQUEDA_FORM_VALUES };
  for (const key of Object.keys(values) as (keyof typeof values)[]) {
    const raw = search.get(key);
    if (raw === null) continue;
    if (key === "soloVigentes") values[key] = raw === "true";
    else values[key] = raw;
  }
  return values;
}

export function readPaginacion(search: URLSearchParams) {
  const page = Number(search.get("page"));
  const limit = Number(search.get("limit"));
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE_OPTIONS.includes(limit) ? limit : DEFAULT_LIMIT,
  };
}

/** `page` va siempre: distingue "buscar sin filtros" de la pantalla inicial. */
export function writeBusquedaSearch(
  values: BuscarDocumentosFormValues,
  { page, limit }: { page: number; limit: number },
): URLSearchParams {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(buildBusquedaParams(values))) {
    if (value !== undefined) search.set(key, String(value));
  }
  search.set("page", String(page));
  if (limit !== DEFAULT_LIMIT) search.set("limit", String(limit));
  return search;
}
