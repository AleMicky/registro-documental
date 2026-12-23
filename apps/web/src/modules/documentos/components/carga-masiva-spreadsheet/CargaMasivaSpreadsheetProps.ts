import type { CatTipoDocumental } from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import type {
  BulkColumnDef,
  BulkRowErrorsMap,
  BulkRowItem,
} from "@/modules/documentos/types";

export interface CargaMasivaSpreadsheetProps {
  rows: BulkRowItem[];
  columns: BulkColumnDef[];
  errorsMap: BulkRowErrorsMap;
  selectedIds: Set<string>;
  tipos: CatTipoDocumental[];
  expedientes: Expediente[];
  isUploading: boolean;
  onToggleSelectRow: (rowId: string) => void;
  onToggleSelectAllVisible: (checked: boolean) => void;
  onCellChange: (rowId: string, col: BulkColumnDef, value: unknown) => void;
  onRemoveRow: (rowId: string) => void;
  onRemoveSelected: () => void;
  onFillDown: (
    visibleRowIndex: number,
    colIndex: number,
    targetScope: "below" | "selected",
  ) => void;
  onPasteGrid: (
    visibleRowIndex: number,
    colIndex: number,
    rawClipboardText: string,
  ) => boolean;
}
