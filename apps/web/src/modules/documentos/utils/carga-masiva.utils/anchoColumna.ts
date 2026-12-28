import type { CatTipoDocumental } from "@/modules/catalogos";
import type { BulkColumnDef, BulkRowItem } from "@/modules/documentos/types";
import { getCellDisplayValue } from "./buildBulkColumns";

/** Ancho medio de un carácter a 12px; holgado para que las mayúsculas quepan. */
const PX_POR_CARACTER = 7.4;
const ANCHO_MAXIMO = 900;

/** Como el autoajuste de Excel: la columna mide lo que su valor más largo. */
export function anchoColumna(
  col: BulkColumnDef,
  rows: BulkRowItem[],
  tipos: CatTipoDocumental[],
): number {
  const textos = rows.map((row) => {
    const valor = getCellDisplayValue(row, col);
    if (col.key === "tipoDocumental") {
      const tipo = tipos.find((t) => t.codigo === valor);
      return tipo ? `${tipo.codigo} — ${tipo.nombre}` : "Sin tipo";
    }
    const opciones = col.opciones?.[col.campo?.catalogoFuente ?? ""];
    return opciones?.find((o) => o.value === valor)?.label ?? valor;
  });
  const caracteres = Math.max(
    col.label.length + 2,
    ...textos.map((texto) => texto.length),
  );
  // Las listas y la fecha llevan controles además del texto.
  const extra =
    col.key === "fechaDocumento"
      ? 150
      : col.kind === "text"
        ? 24
        : col.kind === "select"
          ? 72
          : 80;
  const minimo = col.key === "fechaDocumento" ? 250 : 110;

  return Math.min(
    ANCHO_MAXIMO,
    Math.max(minimo, Math.ceil(caracteres * PX_POR_CARACTER) + extra),
  );
}
