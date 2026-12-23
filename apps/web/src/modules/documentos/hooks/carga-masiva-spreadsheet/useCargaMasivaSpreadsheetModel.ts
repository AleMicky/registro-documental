import { useCallback, useRef, useState } from "react";
import { isColumnApplicableToRow } from "@/modules/documentos/utils/carga-masiva.utils";
import { type CargaMasivaSpreadsheetProps } from "@/modules/documentos/components/carga-masiva-spreadsheet/CargaMasivaSpreadsheetProps";

export function useCargaMasivaSpreadsheetModel({
  rows,
  columns,
  selectedIds,
  expedientes,
  isUploading,
  onFillDown,
}: CargaMasivaSpreadsheetProps) {
  const [activeCell, setActiveCell] = useState<{
    rowIndex: number;
    colIndex: number;
  } | null>(null);
  const cellRefs = useRef<Map<string, HTMLElement>>(new Map());
  const registerInputRef = useCallback(
    (rowIndex: number, colIndex: number, el: HTMLElement | null) => {
      const key = `${rowIndex}:${colIndex}`;
      if (el) {
        cellRefs.current.set(key, el);
      } else {
        cellRefs.current.delete(key);
      }
    },
    [],
  );
  const focusCell = useCallback((rowIndex: number, colIndex: number) => {
    const el = cellRefs.current.get(`${rowIndex}:${colIndex}`);
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement && el.type === "text") {
        el.select();
      }
      setActiveCell({ rowIndex, colIndex });
    }
  }, []);
  const handleNavigate = useCallback(
    (rowIndex: number, colIndex: number, dRow: number, dCol: number) => {
      if (rows.length === 0 || columns.length === 0) return;

      let nextRow = rowIndex + dRow;
      let nextCol = colIndex + dCol;

      // Wrap horizontal al tabular más allá del borde
      if (dCol !== 0) {
        if (nextCol >= columns.length) {
          nextCol = 0;
          nextRow += 1;
        } else if (nextCol < 0) {
          nextCol = columns.length - 1;
          nextRow -= 1;
        }
      }

      // Buscar siguiente celda enfocable (saltando N/A o bloqueadas)
      const maxSteps = rows.length * columns.length;
      for (let step = 0; step < maxSteps; step += 1) {
        if (nextRow < 0 || nextRow >= rows.length) return;
        const row = rows[nextRow];
        const col = columns[nextCol];
        const locked =
          isUploading || row.status === "success" || row.status === "uploading";

        if (!locked && isColumnApplicableToRow(col, row)) {
          focusCell(nextRow, nextCol);
          return;
        }

        if (dCol !== 0) {
          nextCol += dCol;
          if (nextCol >= columns.length) {
            nextCol = 0;
            nextRow += 1;
          } else if (nextCol < 0) {
            nextCol = columns.length - 1;
            nextRow -= 1;
          }
        } else {
          nextRow += dRow;
        }
      }
    },
    [columns, focusCell, isUploading, rows],
  );
  const handleActivate = useCallback((rowIndex: number, colIndex: number) => {
    setActiveCell({ rowIndex, colIndex });
  }, []);
  const handleFillDownShortcut = useCallback(
    (rowIndex: number, colIndex: number) => {
      onFillDown(
        rowIndex,
        colIndex,
        selectedIds.size > 0 ? "selected" : "below",
      );
    },
    [onFillDown, selectedIds.size],
  );
  const openExpedientes = expedientes.filter(
    (exp) =>
      Boolean(exp.alfrescoFolderId) &&
      exp.estado !== "CERRADO" &&
      exp.estado !== "ARCHIVADO",
  );
  const editableVisibleRows = rows.filter(
    (r) => r.status !== "uploading" && r.status !== "success",
  );
  const allVisibleSelected =
    editableVisibleRows.length > 0 &&
    editableVisibleRows.every((r) => selectedIds.has(r.id));
  const activeCol =
    activeCell && columns[activeCell.colIndex]
      ? columns[activeCell.colIndex]
      : null;
  const activeRow =
    activeCell && rows[activeCell.rowIndex] ? rows[activeCell.rowIndex] : null;
  const canFillFromActive = Boolean(
    activeCell &&
    activeCol &&
    activeRow &&
    !isUploading &&
    activeRow.status !== "success" &&
    activeRow.status !== "uploading" &&
    isColumnApplicableToRow(activeCol, activeRow),
  );

  return {
    activeCell,
    registerInputRef,
    handleNavigate,
    handleActivate,
    handleFillDownShortcut,
    openExpedientes,
    editableVisibleRows,
    allVisibleSelected,
    activeCol,
    canFillFromActive,
  };
}
