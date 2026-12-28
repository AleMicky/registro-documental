import {
  createColumnHelper,
  metaHelper,
  rowSelectionFeature,
  tableFeatures,
} from "@tanstack/react-table";
import { Checkbox } from "@/components/ui/checkbox";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { CeldaEditable } from "./CeldaEditable";
import { ArchivoCelda } from "./ArchivoCelda";
import { EstadoCelda } from "./EstadoCelda";
import { ObservacionCelda } from "./ObservacionCelda";

interface Meta {
  /** Clases compartidas por el encabezado y las celdas. */
  className?: string;
  /** Columna editable, para medir su ancho. */
  bulk?: BulkColumnDef;
}

export const gridFeatures = tableFeatures({
  columnMeta: metaHelper<Meta>(),
  rowSelectionFeature,
});

const helper = createColumnHelper<typeof gridFeatures, BulkRowItem>();

export function createGridColumns(bulkColumns: BulkColumnDef[]) {
  return helper.columns([
    helper.display({
      id: "_select",
      meta: { className: "sticky left-0 w-[56px] min-w-[56px]" },
      header: ({ table }) => (
        <div className="flex items-center justify-center gap-1.5">
          <Checkbox
            checked={
              table.getIsAllRowsSelected()
                ? true
                : table.getIsSomeRowsSelected()
                  ? "indeterminate"
                  : false
            }
            onCheckedChange={(v) => table.toggleAllRowsSelected(v === true)}
            aria-label="Seleccionar todas las filas"
          />
          <span className="font-mono text-[11px]">#</span>
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-1.5">
          <Checkbox
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            onCheckedChange={(v) => row.toggleSelected(v === true)}
            aria-label={`Seleccionar fila ${row.index + 1}`}
          />
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {row.index + 1}
          </span>
        </div>
      ),
    }),
    helper.display({
      id: "_estado",
      meta: { className: "sticky left-[56px] w-[92px] min-w-[92px] px-1" },
      header: "Estado",
      cell: ({ row }) => <EstadoCelda row={row.original} />,
    }),
    helper.display({
      id: "_archivo",
      meta: { className: "sticky left-[148px] max-w-[340px] border-r-2" },
      header: () => <span className="px-2">Archivo</span>,
      cell: ({ row }) => <ArchivoCelda row={row.original} />,
    }),
    helper.display({
      id: "_observacion",
      meta: { className: "w-[220px] min-w-[220px]" },
      header: () => <span className="px-2">Observación</span>,
      cell: ({ row }) => (
        <ObservacionCelda row={row.original} columns={bulkColumns} />
      ),
    }),
    ...bulkColumns.map((col, colIndex) =>
      helper.display({
        id: col.key,
        meta: { bulk: col },
        header: () => (
          <span className="px-2">
            {col.label}
            {col.required && <span className="ml-0.5 text-destructive">*</span>}
          </span>
        ),
        cell: ({ row }) => (
          <CeldaEditable
            row={row.original}
            rowIndex={row.index}
            col={col}
            colIndex={colIndex}
          />
        ),
      }),
    ),
  ]);
}
