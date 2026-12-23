import type { BulkRowItem } from "@/modules/documentos/types/carga-masiva.types";
import type { FileTypeVisual } from "@/modules/documentos/utils/file.utils";
import type { LucideIcon } from "lucide-react";
import type { BulkColumnDef } from "@/modules/documentos/types/carga-masiva.types";
import type { CatTipoDocumental } from "@/modules/catalogos/types/tipos-documentales.types";
import { AlertCircle, CheckCircle2, Clock, Loader2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isColumnApplicableToRow } from "@/modules/documentos/utils/carga-masiva.utils";
import { SpreadsheetCell } from "@/modules/documentos/components/carga-masiva/SpreadsheetCell";
import { useCargaMasivaSpreadsheetModel } from "@/modules/documentos/hooks/carga-masiva-spreadsheet/useCargaMasivaSpreadsheetModel";

interface CargaMasivaSpreadsheetSectionProps {
  row: BulkRowItem;
  isSelected: boolean;
  isRowLocked: boolean;
  rowIndex: number;
  onToggleSelectRow: (rowId: string) => void;
  errorCount: number;
  firstErrorMessage: string | null;
  visual: FileTypeVisual;
  FileIcon: LucideIcon;
  isUploading: boolean;
  onRemoveRow: (rowId: string) => void;
  columns: BulkColumnDef[];
  activeCell: ReturnType<typeof useCargaMasivaSpreadsheetModel>["activeCell"];
  rowErrors: Record<string, string>;
  tipos: CatTipoDocumental[];
  openExpedientes: ReturnType<
    typeof useCargaMasivaSpreadsheetModel
  >["openExpedientes"];
  registerInputRef: ReturnType<
    typeof useCargaMasivaSpreadsheetModel
  >["registerInputRef"];
  handleActivate: ReturnType<
    typeof useCargaMasivaSpreadsheetModel
  >["handleActivate"];
  onCellChange: (rowId: string, col: BulkColumnDef, value: unknown) => void;
  handleNavigate: ReturnType<
    typeof useCargaMasivaSpreadsheetModel
  >["handleNavigate"];
  handleFillDownShortcut: ReturnType<
    typeof useCargaMasivaSpreadsheetModel
  >["handleFillDownShortcut"];
  onPasteGrid: (
    visibleRowIndex: number,
    colIndex: number,
    rawClipboardText: string,
  ) => boolean;
}

export function CargaMasivaSpreadsheetSection({
  row,
  isSelected,
  isRowLocked,
  rowIndex,
  onToggleSelectRow,
  errorCount,
  firstErrorMessage,
  visual,
  FileIcon,
  isUploading,
  onRemoveRow,
  columns,
  activeCell,
  rowErrors,
  tipos,
  openExpedientes,
  registerInputRef,
  handleActivate,
  onCellChange,
  handleNavigate,
  handleFillDownShortcut,
  onPasteGrid,
}: CargaMasivaSpreadsheetSectionProps) {
  return (
    <tr
      key={row.id}
      className={cn(
        "group transition-colors hover:bg-muted/20",
        isSelected && "bg-primary/[0.03]",
      )}
    >
      {/* Fija 1: Checkbox + Número */}
      <td className="sticky left-0 z-10 h-8 w-[64px] min-w-[64px] border-r border-b border-border/70 bg-card px-2 text-center group-hover:bg-muted/30">
        <div className="flex items-center justify-center gap-1.5">
          <input
            type="checkbox"
            checked={isSelected}
            disabled={isRowLocked}
            aria-label={`Seleccionar fila ${rowIndex + 1}`}
            onChange={() => onToggleSelectRow(row.id)}
            className="size-3.5 cursor-pointer rounded border-input accent-primary disabled:opacity-40"
          />
          <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
            {rowIndex + 1}
          </span>
        </div>
      </td>

      {/* Fija 2: Estado */}
      <td className="sticky left-[64px] z-10 h-8 w-[124px] min-w-[124px] border-r border-b border-border/70 bg-card px-2 group-hover:bg-muted/30">
        {row.status === "uploading" ? (
          <Badge
            variant="secondary"
            className="h-5 gap-1 px-1.5 text-[10px] font-medium"
          >
            <Loader2 className="size-2.5 animate-spin text-primary" />
            Subiendo...
          </Badge>
        ) : row.status === "success" ? (
          <Badge
            variant="outline"
            title={
              row.createdDocumento?.codigo
                ? `Registrado con código ${row.createdDocumento.codigo}`
                : "Documento registrado correctamente"
            }
            className="h-5 max-w-[110px] gap-1 truncate border-emerald-500/35 bg-emerald-500/10 px-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
          >
            <CheckCircle2 className="size-2.5 shrink-0" />
            <span className="truncate">
              {row.createdDocumento?.codigo || "Registrado"}
            </span>
          </Badge>
        ) : row.status === "error" ? (
          <Badge
            variant="outline"
            title={row.errorMessage ?? "Error al subir"}
            className="h-5 max-w-[110px] gap-1 truncate border-destructive/40 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive"
          >
            <AlertCircle className="size-2.5 shrink-0" />
            <span className="truncate">Falló</span>
          </Badge>
        ) : errorCount > 0 ? (
          <Badge
            variant="outline"
            title={firstErrorMessage ?? "Campos con error"}
            className="h-5 gap-1 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-800 dark:text-amber-300"
          >
            <AlertCircle className="size-2.5 shrink-0" />
            {errorCount} error{errorCount === 1 ? "" : "es"}
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="h-5 gap-1 px-1.5 text-[10px] font-normal text-muted-foreground"
          >
            <Clock className="size-2.5 shrink-0" />
            Listo
          </Badge>
        )}
      </td>

      {/* Fija 3: Archivo */}
      <td className="sticky left-[188px] z-10 h-8 w-[220px] min-w-[220px] border-r-2 border-b border-border/80 bg-card px-2 group-hover:bg-muted/30">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded border",
                visual.containerClass,
              )}
              title={visual.extLabel}
            >
              <FileIcon className="size-3" />
            </span>
            <div className="min-w-0 leading-tight">
              <p
                className="truncate text-[11px] font-medium text-foreground"
                title={row.file.name}
              >
                {row.file.name}
              </p>
              <p className="font-mono text-[9.5px] text-muted-foreground tabular-nums">
                {formatBytes(row.file.size)}
              </p>
            </div>
          </div>

          {!isUploading && row.status !== "uploading" && (
            <button
              type="button"
              onClick={() => onRemoveRow(row.id)}
              title="Quitar fila"
              aria-label={`Quitar ${row.file.name}`}
              className="shrink-0 rounded p-0.5 text-muted-foreground/70 opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </td>

      {/* Celdas editables */}
      {columns.map((col, colIndex) => (
        <SpreadsheetCell
          key={col.key}
          row={row}
          rowIndex={rowIndex}
          col={col}
          colIndex={colIndex}
          applicable={isColumnApplicableToRow(col, row)}
          locked={isRowLocked}
          isActive={
            activeCell?.rowIndex === rowIndex &&
            activeCell?.colIndex === colIndex
          }
          error={rowErrors?.[col.key]}
          tipos={tipos}
          expedientes={openExpedientes}
          registerInputRef={registerInputRef}
          onActivate={handleActivate}
          onChange={onCellChange}
          onNavigate={handleNavigate}
          onFillDown={handleFillDownShortcut}
          onPasteGrid={onPasteGrid}
        />
      ))}
    </tr>
  );
}
