import type { BulkColumnDef, BulkRowItem } from "../../types";
import { validateBulkRows } from "../carga-masiva.utils/validateBulkRows";

/** Por archivo, los campos que la carpeta exige o que quedaron mal. */
export function pendientesPlantilla(
  rows: BulkRowItem[],
  columns: BulkColumnDef[],
  niveles: { value: string }[],
): string[] {
  const errores = validateBulkRows({ rows, columns, niveles });
  return rows.flatMap((row) => {
    const campos = columns
      .filter((col) => errores[row.id]?.[col.key])
      .map((col) => col.label);
    return campos.length > 0
      ? [`${row.file.name}: falta completar o corregir ${campos.join(", ")}.`]
      : [];
  });
}
