/** Valor de los selectores cuando no filtran. */
export const FILTRO_TODOS = "ALL";

export interface DocumentosFiltros {
  search: string;
  expedienteId: string;
  tipoDocumental: string;
  estado: string;
  page: number;
  /** Columna de orden, con «-» delante si es descendente; vacío = recientes. */
  orden: string;
}

/** Columnas que la API sabe ordenar; coinciden con los id de la tabla. */
const ORDEN_CAMPOS = [
  "titulo",
  "tipoDocumental",
  "estado",
  "creadoPor",
  "createdAt",
];

export interface OrdenColumna {
  id: string;
  desc: boolean;
}

export function leerOrden(orden: string): OrdenColumna | null {
  const desc = orden.startsWith("-");
  const id = desc ? orden.slice(1) : orden;
  return ORDEN_CAMPOS.includes(id) ? { id, desc } : null;
}

export function escribirOrden(columna: OrdenColumna | undefined): string {
  return columna ? `${columna.desc ? "-" : ""}${columna.id}` : "";
}

/** Parámetro de la URL de Documentos que guarda cada filtro. */
const PARAMS: Record<keyof DocumentosFiltros, string> = {
  search: "q",
  expedienteId: "expedienteId",
  tipoDocumental: "tipo",
  estado: "estado",
  page: "pagina",
  orden: "orden",
};

/** Limpiar los filtros conserva el orden elegido. */
export const SIN_FILTROS: Omit<DocumentosFiltros, "orden"> = {
  search: "",
  expedienteId: FILTRO_TODOS,
  tipoDocumental: FILTRO_TODOS,
  estado: FILTRO_TODOS,
  page: 1,
};

const POR_DEFECTO: DocumentosFiltros = { ...SIN_FILTROS, orden: "" };

export function leerFiltros(params: URLSearchParams): DocumentosFiltros {
  const page = Number(params.get(PARAMS.page));
  const orden = params.get(PARAMS.orden) ?? "";
  return {
    search: params.get(PARAMS.search)?.trim() ?? "",
    expedienteId: params.get(PARAMS.expedienteId) || FILTRO_TODOS,
    tipoDocumental: params.get(PARAMS.tipoDocumental) || FILTRO_TODOS,
    estado: params.get(PARAMS.estado) || FILTRO_TODOS,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    orden: leerOrden(orden) ? orden : "",
  };
}

/**
 * Aplica cambios sobre la URL sin tocar el resto de parámetros. Cambiar un
 * filtro vuelve a la primera página; los valores por defecto no se escriben.
 */
export function escribirFiltros(
  params: URLSearchParams,
  cambios: Partial<DocumentosFiltros>,
): URLSearchParams {
  const next = new URLSearchParams(params);
  const filtros = { ...leerFiltros(params), page: 1, ...cambios };

  for (const key of Object.keys(PARAMS) as (keyof DocumentosFiltros)[]) {
    if (filtros[key] === POR_DEFECTO[key]) next.delete(PARAMS[key]);
    else next.set(PARAMS[key], String(filtros[key]));
  }
  return next;
}

export function hayFiltrosActivos(filtros: DocumentosFiltros): boolean {
  return (["search", "expedienteId", "tipoDocumental", "estado"] as const).some(
    (key) => filtros[key] !== SIN_FILTROS[key],
  );
}
