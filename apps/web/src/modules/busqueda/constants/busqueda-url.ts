import type {
  BuscarDocumentosFormValues,
  OrdenBusqueda,
} from "@/modules/documentos";
import { CAMPO_FECHA } from "@/modules/catalogos/types/campos-base";
import { escribirRangoFechas } from "@/modules/documentos/utils/rango-fechas";
import { buildBusquedaParams } from "./busqueda.constants";

export const PAGE_SIZE_OPTIONS = [10, 15, 25, 50];
const DEFAULT_LIMIT = 25;
const DEFAULT_ORDEN: OrdenBusqueda = "relevancia";
const ORDENES: OrdenBusqueda[] = [
  DEFAULT_ORDEN,
  "recientes",
  "antiguos",
  "titulo",
];

export interface VistaBusqueda {
  page: number;
  limit: number;
  orden: OrdenBusqueda;
}

/** El enlace puede llegar editado o cortado: lo que no sea válido se ignora. */
function leerMetadatos(raw: string): Record<string, string | string[]> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([, valor]) =>
          typeof valor === "string" ||
          (Array.isArray(valor) && valor.every((v) => typeof v === "string")),
      ),
    );
  } catch {
    return {};
  }
}

/** Enlaces guardados cuando cada filtro tenía su propio parámetro. */
const PARAMETROS_ANTERIORES: Record<string, string> = {
  tipoDocumental: "tipoDocumental",
  especialidadCodigo: "especialidadCodigo",
  etapaCodigo: "etapaCodigo",
  confidencialidad: "confidencialidad",
  estado: "estado",
  palabraClave: "palabrasClave",
};

function leerParametrosAnteriores(search: URLSearchParams) {
  const metadatos: Record<string, string> = {};
  for (const [parametro, clave] of Object.entries(PARAMETROS_ANTERIORES)) {
    const valor = search.get(parametro);
    if (valor) metadatos[clave] = valor;
  }
  const fechas = escribirRangoFechas(
    search.get("fechaDesde") ?? "",
    search.get("fechaHasta") ?? "",
  );
  if (fechas) metadatos[CAMPO_FECHA] = fechas;
  return metadatos;
}

export function readBusquedaValues(
  search: URLSearchParams,
): BuscarDocumentosFormValues {
  return {
    q: search.get("q") ?? "",
    sitio: search.get("sitio") ?? "",
    extension: (search.get("extension") ?? "").split(",").filter(Boolean),
    metadatos: {
      ...leerParametrosAnteriores(search),
      ...leerMetadatos(search.get("metadatos") ?? "{}"),
    },
  };
}

export function readVista(search: URLSearchParams): VistaBusqueda {
  const page = Number(search.get("page"));
  const limit = Number(search.get("limit"));
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE_OPTIONS.includes(limit) ? limit : DEFAULT_LIMIT,
    orden:
      ORDENES.find((o) => o === search.get("orden")) ?? DEFAULT_ORDEN,
  };
}

/** `page` va siempre: distingue "buscar sin filtros" de la pantalla inicial. */
export function writeBusquedaSearch(
  values: BuscarDocumentosFormValues,
  {
    page,
    limit,
    orden = DEFAULT_ORDEN,
  }: Omit<VistaBusqueda, "orden"> & Partial<VistaBusqueda>,
): URLSearchParams {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(buildBusquedaParams(values))) {
    if (value !== undefined) search.set(key, String(value));
  }
  search.set("page", String(page));
  if (limit !== DEFAULT_LIMIT) search.set("limit", String(limit));
  if (orden !== DEFAULT_ORDEN) search.set("orden", orden);
  return search;
}
