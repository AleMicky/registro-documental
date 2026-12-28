import type { CatTipoDocumental } from "@/modules/catalogos";
import type { BulkColumnDef, BulkRowItem } from "@/modules/documentos/types";
import { getCellDisplayValue, SIN_FECHA } from "./buildBulkColumns";

/** El valor de una celda tal como lo lee una persona. */
export function textoCelda(
  col: BulkColumnDef,
  row: BulkRowItem,
  tipos: CatTipoDocumental[],
  niveles: { value: string; label: string }[],
): string {
  if (col.key === "fechaDocumento" && row.metadatos[SIN_FECHA] === "true") {
    return "No identificada";
  }
  const valor = getCellDisplayValue(row, col);
  if (col.key === "tipoDocumental") {
    const tipo = tipos.find((t) => t.codigo === valor);
    return tipo ? `${tipo.codigo} — ${tipo.nombre}` : valor;
  }
  if (col.key === "confidencialidad") {
    return niveles.find((n) => n.value === valor)?.label ?? valor;
  }
  if (col.campo?.tipoControl === "FECHA") {
    return valor.split("-").reverse().join("/");
  }
  if (col.campo?.tipoControl === "BOOLEANO" && valor) {
    return valor === "true" ? "Sí" : "No";
  }
  const opciones = col.opciones?.[col.campo?.catalogoFuente ?? ""];
  return opciones?.find((o) => o.value === valor)?.label ?? valor;
}
