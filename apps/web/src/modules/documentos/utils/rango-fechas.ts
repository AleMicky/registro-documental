const RANGO = /^(\d{4}-\d{2}-\d{2})?\.\.(\d{4}-\d{2}-\d{2})?$/;

/** Lee "2026-01-01..2026-12-31"; cualquiera de los extremos puede faltar. */
export function leerRangoFechas(
  valor?: string,
): { desde: string; hasta: string } | null {
  const partes = RANGO.exec(valor ?? "");
  return partes && { desde: partes[1] ?? "", hasta: partes[2] ?? "" };
}

export function escribirRangoFechas(desde: string, hasta: string): string {
  return desde || hasta ? `${desde}..${hasta}` : "";
}
