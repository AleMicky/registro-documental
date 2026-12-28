import type { BulkColumnDef, BulkRowItem } from "../../types";
import { observacionFila } from "../../utils/carga-masiva.utils/observacionFila";
import { useGrid } from "./grid-context";

export function ObservacionCelda({
  row,
  columns,
}: {
  row: BulkRowItem;
  columns: BulkColumnDef[];
}) {
  const { errorsMap } = useGrid();
  if (row.status === "success") return null;
  const texto =
    row.errorMessage ?? observacionFila(columns, errorsMap[row.id]);

  return (
    <p
      className={
        texto
          ? "px-2 py-1 whitespace-normal text-amber-800 dark:text-amber-300"
          : "px-2 py-1 text-muted-foreground"
      }
    >
      {texto || "Completo"}
    </p>
  );
}
