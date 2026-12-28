import type { BulkColumnDef } from "../../types";

/** Qué falta llenar y qué está mal en una fila; vacío si está completa. */
export function observacionFila(
  columns: BulkColumnDef[],
  errores: Record<string, string> | undefined,
): string {
  if (!errores) return "";
  const falta: string[] = [];
  const revisar: string[] = [];
  for (const col of columns) {
    const error = errores[col.key];
    if (!error) continue;
    if (error.endsWith("es obligatorio.")) falta.push(col.label);
    else revisar.push(`${col.label} (${error.replace(/\.$/, "")})`);
  }
  return [
    falta.length > 0 && `Falta: ${falta.join(", ")}`,
    revisar.length > 0 && `Revisar: ${revisar.join(", ")}`,
  ]
    .filter(Boolean)
    .join(". ");
}
