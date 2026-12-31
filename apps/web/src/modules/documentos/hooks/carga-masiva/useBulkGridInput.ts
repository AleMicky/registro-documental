import { useCallback } from "react";
import { toast } from "@/lib/toast";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import {
  applyCellValueToRow,
  coercePastedCellValue,
  getCellDisplayValue,
  isColumnApplicableToRow,
  parseClipboardGrid,
} from "../../utils/carga-masiva.utils";
import type { ColumnaPlantilla } from "../../utils/plantilla-excel/columnas-plantilla";
import type { BulkGrid } from "./useBulkGrid";

interface Params {
  grid: BulkGrid;
  visibleRows: BulkRowItem[];
  columns: BulkColumnDef[];
  /** Las mismas columnas, con sus valores admitidos. */
  columnas: ColumnaPlantilla[];
}

/** Rellenar hacia abajo y pegar bloques desde una hoja de cálculo. */
export function useBulkGridInput({
  grid,
  visibleRows,
  columns,
  columnas,
}: Params) {
  const { cambiarRows, selectedIds } = grid;

  const handleFillDown = useCallback(
    (
      visibleRowIndex: number,
      colIndex: number,
      targetScope: "below" | "selected",
    ) => {
      const sourceRow = visibleRows[visibleRowIndex];
      const col = columns[colIndex];
      if (!sourceRow || !col) return;

      const sourceValue = getCellDisplayValue(sourceRow, col);

      const targetRowIds = new Set<string>();
      if (targetScope === "selected" && selectedIds.size > 0) {
        for (const id of selectedIds) {
          if (id !== sourceRow.id) targetRowIds.add(id);
        }
      } else {
        for (let i = visibleRowIndex + 1; i < visibleRows.length; i += 1) {
          targetRowIds.add(visibleRows[i].id);
        }
      }

      if (targetRowIds.size === 0) {
        toast.info("No hay filas destino para rellenar.");
        return;
      }

      let filled = 0;
      cambiarRows(`«${col.label}» replicado`, (prev) =>
        prev.map((row) => {
          if (!targetRowIds.has(row.id)) return row;
          if (row.status === "success" || row.status === "uploading") {
            return row;
          }
          if (!isColumnApplicableToRow(col, row)) return row;
          filled += 1;
          return applyCellValueToRow(row, col, sourceValue);
        }),
      );
      if (filled > 0) {
        toast.success(`Columna "${col.label}" replicada en ${filled} fila(s).`);
      }
    },
    [cambiarRows, columns, selectedIds, visibleRows],
  );

  const handlePasteGrid = useCallback(
    (
      visibleRowIndex: number,
      colIndex: number,
      rawClipboardText: string,
    ): boolean => {
      const matrix = parseClipboardGrid(rawClipboardText);
      if (matrix.length === 0) return false;

      const updatesByRowId = new Map<
        string,
        Array<{ col: BulkColumnDef; value: unknown }>
      >();
      let cellsCount = 0;

      for (let rOffset = 0; rOffset < matrix.length; rOffset += 1) {
        const targetVisibleRow = visibleRows[visibleRowIndex + rOffset];
        if (!targetVisibleRow) break;
        if (
          targetVisibleRow.status === "success" ||
          targetVisibleRow.status === "uploading"
        ) {
          continue;
        }

        const line = matrix[rOffset];
        for (let cOffset = 0; cOffset < line.length; cOffset += 1) {
          const targetCol = columns[colIndex + cOffset];
          if (!targetCol) break;

          const coerced = coercePastedCellValue(
            line[cOffset],
            columnas[colIndex + cOffset],
          );

          const list = updatesByRowId.get(targetVisibleRow.id) ?? [];
          list.push({ col: targetCol, value: coerced });
          updatesByRowId.set(targetVisibleRow.id, list);
          cellsCount += 1;
        }
      }

      if (updatesByRowId.size === 0) return false;

      cambiarRows(`${cellsCount} celda(s) pegadas`, (prev) =>
        prev.map((row) => {
          const rowUpdates = updatesByRowId.get(row.id);
          if (!rowUpdates) return row;

          let nextRow = row;
          for (const { col, value } of rowUpdates) {
            if (!isColumnApplicableToRow(col, nextRow)) continue;
            nextRow = applyCellValueToRow(nextRow, col, value);
          }
          return nextRow;
        }),
      );

      toast.success(`Se pegaron ${cellsCount} celda(s) desde el portapapeles.`);
      return true;
    },
    [cambiarRows, columnas, columns, visibleRows],
  );

  return { handleFillDown, handlePasteGrid };
}
