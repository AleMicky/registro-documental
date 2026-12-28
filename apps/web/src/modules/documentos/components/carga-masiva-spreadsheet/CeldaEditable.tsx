import type { BulkColumnDef, BulkRowItem } from "../../types";
import { SpreadsheetCell } from "../carga-masiva/SpreadsheetCell";
import { useGrid } from "./grid-context";

export function CeldaEditable({
  row,
  rowIndex,
  col,
  colIndex,
}: {
  row: BulkRowItem;
  rowIndex: number;
  col: BulkColumnDef;
  colIndex: number;
}) {
  const { errorsMap, tipos, isUploading, model, onCellChange, onPasteGrid } =
    useGrid();
  return (
    <SpreadsheetCell
      row={row}
      rowIndex={rowIndex}
      col={col}
      colIndex={colIndex}
      locked={
        isUploading || row.status === "uploading" || row.status === "success"
      }
      isActive={
        model.activeCell?.rowIndex === rowIndex &&
        model.activeCell?.colIndex === colIndex
      }
      error={errorsMap[row.id]?.[col.key]}
      tipos={tipos}
      registerInputRef={model.registerInputRef}
      onActivate={model.handleActivate}
      onChange={onCellChange}
      onNavigate={model.handleNavigate}
      onFillDown={model.handleFillDownShortcut}
      onPasteGrid={onPasteGrid}
    />
  );
}
