import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { BulkColumnDef, BulkRowErrorsMap, BulkRowItem } from "../../types";

interface Props {
  rows: BulkRowItem[];
  columns: BulkColumnDef[];
  errorsMap: BulkRowErrorsMap;
  /** Se llama antes de enfocar, para que la fila no quede filtrada. */
  onShowAll: () => void;
}

function focusCell(rowId: string, key: string) {
  const cell = document.querySelector(`[data-cell="${rowId}:${key}"]`);
  cell?.scrollIntoView({ block: "center", inline: "center" });
  cell
    ?.querySelector<HTMLElement>("input, select, textarea, button")
    ?.focus({ preventScroll: true });
}

/** Qué falta completar, agrupado por campo, con salto a la primera celda. */
export function CargaMasivaPendientes({
  rows,
  columns,
  errorsMap,
  onShowAll,
}: Props) {
  const porRevisar = rows.filter((row) => row.status !== "success");
  if (porRevisar.length === 0) return null;

  const campos = columns.flatMap((col) => {
    const conError = porRevisar.filter((row) => errorsMap[row.id]?.[col.key]);
    return conError.length > 0
      ? [{ col, total: conError.length, rowId: conError[0].id }]
      : [];
  });

  if (campos.length === 0) {
    return (
      <p
        role="status"
        className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400"
      >
        <CheckCircle2 className="size-4 shrink-0" />
        Todo completo: ya puedes registrar los documentos.
      </p>
    );
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/8 px-3.5 py-2 text-xs"
    >
      <span className="flex items-center gap-2 font-medium text-amber-800 dark:text-amber-300">
        <AlertCircle className="size-4 shrink-0" />
        Falta corregir:
      </span>
      {campos.map(({ col, total, rowId }) => (
        <button
          key={col.key}
          type="button"
          title="Ir a la primera celda pendiente"
          className="rounded-full border border-amber-500/40 bg-background px-2.5 py-1 font-medium transition-colors hover:bg-amber-500/10 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
          onClick={() => {
            onShowAll();
            requestAnimationFrame(() => focusCell(rowId, col.key));
          }}
        >
          {col.label}
          <span className="ml-1 text-muted-foreground tabular-nums">
            {total} fila(s)
          </span>
        </button>
      ))}
    </div>
  );
}
