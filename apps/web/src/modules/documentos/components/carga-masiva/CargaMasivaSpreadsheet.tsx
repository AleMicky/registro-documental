import { ArrowDownToLine, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getFileTypeVisual } from "@/modules/documentos/utils/file.utils";
import { type CargaMasivaSpreadsheetProps } from "@/modules/documentos/components/carga-masiva-spreadsheet/CargaMasivaSpreadsheetProps";
import { useCargaMasivaSpreadsheetModel } from "@/modules/documentos/hooks/carga-masiva-spreadsheet/useCargaMasivaSpreadsheetModel";
import { CargaMasivaSpreadsheetSection } from "@/modules/documentos/components/carga-masiva-spreadsheet/CargaMasivaSpreadsheetSection";

export function CargaMasivaSpreadsheet({
  rows,
  columns,
  errorsMap,
  selectedIds,
  tipos,
  expedientes,
  isUploading,
  onToggleSelectRow,
  onToggleSelectAllVisible,
  onCellChange,
  onRemoveRow,
  onRemoveSelected,
  onFillDown,
  onPasteGrid,
}: CargaMasivaSpreadsheetProps) {
  const m0 = useCargaMasivaSpreadsheetModel({
    rows,
    columns,
    errorsMap,
    selectedIds,
    tipos,
    expedientes,
    isUploading,
    onToggleSelectRow,
    onToggleSelectAllVisible,
    onCellChange,
    onRemoveRow,
    onRemoveSelected,
    onFillDown,
    onPasteGrid,
  });
  const {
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
  } = m0;

  return (
    <div className="overflow-hidden rounded-lg border border-border/80 bg-card shadow-2xs">
      {/* Barra contextual estilo barra de fórmulas / acciones de hoja */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/30 px-3 py-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          {activeCell && activeCol ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-foreground">
              <Badge
                variant="secondary"
                className="h-4.5 px-1.5 font-mono text-[10px]"
              >
                F{activeCell.rowIndex + 1} · {activeCol.label}
              </Badge>
            </span>
          ) : (
            <span className="text-muted-foreground">
              Haz clic en cualquier celda para editar o pega desde Excel
            </span>
          )}

          {canFillFromActive && activeCell && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-6 gap-1 px-2 text-[11px]"
              onClick={() =>
                onFillDown(
                  activeCell.rowIndex,
                  activeCell.colIndex,
                  selectedIds.size > 0 ? "selected" : "below",
                )
              }
            >
              <ArrowDownToLine className="size-3" />
              {selectedIds.size > 0
                ? `Copiar a seleccionadas (${selectedIds.size})`
                : "Rellenar abajo (Ctrl+D)"}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.size > 0 && !isUploading && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-6 gap-1 px-2 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={onRemoveSelected}
            >
              <Trash2 className="size-3" />
              Quitar seleccionadas ({selectedIds.size})
            </Button>
          )}
          <span className="hidden text-[10px] text-muted-foreground xl:inline">
            Tab / Enter: moverse · Ctrl+V: pegar bloque Excel · Ctrl+D: rellenar
            abajo · Ctrl+Z: deshacer
          </span>
        </div>
      </div>

      {/* Grilla scrollable estilo Excel */}
      <div className="max-h-[calc(100vh-370px)] min-h-[260px] overflow-auto">
        <table className="w-max min-w-full border-separate border-spacing-0 text-left text-xs">
          <thead className="sticky top-0 z-20 bg-muted/95 backdrop-blur-xs">
            <tr>
              {/* Columna fija 1: Selección y # */}
              <th className="sticky left-0 z-30 h-8 w-[64px] min-w-[64px] border-r border-b border-border/80 bg-muted px-2 text-center font-semibold text-muted-foreground">
                <div className="flex items-center justify-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    disabled={isUploading || editableVisibleRows.length === 0}
                    aria-label="Seleccionar todas las filas"
                    onChange={(e) => onToggleSelectAllVisible(e.target.checked)}
                    className="size-3.5 cursor-pointer rounded border-input accent-primary"
                  />
                  <span className="font-mono text-[10px]">#</span>
                </div>
              </th>

              {/* Columna fija 2: Estado */}
              <th className="sticky left-[64px] z-30 h-8 w-[124px] min-w-[124px] border-r border-b border-border/80 bg-muted px-2 font-semibold text-muted-foreground">
                Estado
              </th>

              {/* Columna fija 3: Archivo */}
              <th className="sticky left-[188px] z-30 h-8 w-[220px] min-w-[220px] border-r-2 border-b border-border/90 bg-muted px-2.5 font-semibold text-muted-foreground">
                Archivo
              </th>

              {/* Columnas editables */}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "h-8 border-r border-b border-border/80 px-2 font-semibold text-foreground/90 select-none",
                    col.widthClass,
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate" title={col.label}>
                      {col.label}
                      {col.required && (
                        <span className="ml-0.5 text-destructive">*</span>
                      )}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 3}
                  className="py-10 text-center text-xs text-muted-foreground"
                >
                  No hay filas que coincidan con el filtro seleccionado.
                </td>
              </tr>
            ) : (
              rows.map((row, rowIndex) => {
                const rowErrors = errorsMap[row.id];
                const errorCount = rowErrors
                  ? Object.keys(rowErrors).length
                  : 0;
                const firstErrorMessage = rowErrors
                  ? Object.values(rowErrors)[0]
                  : null;
                const visual = getFileTypeVisual(row.file.name, row.file.type);
                const FileIcon = visual.icon;
                const isRowLocked =
                  isUploading ||
                  row.status === "uploading" ||
                  row.status === "success";
                const isSelected = selectedIds.has(row.id);

                return (
                  <CargaMasivaSpreadsheetSection
                    key={row.id}
                    row={row}
                    isSelected={isSelected}
                    isRowLocked={isRowLocked}
                    rowIndex={rowIndex}
                    onToggleSelectRow={onToggleSelectRow}
                    errorCount={errorCount}
                    firstErrorMessage={firstErrorMessage}
                    visual={visual}
                    FileIcon={FileIcon}
                    isUploading={isUploading}
                    onRemoveRow={onRemoveRow}
                    columns={columns}
                    activeCell={activeCell}
                    rowErrors={rowErrors}
                    tipos={tipos}
                    openExpedientes={openExpedientes}
                    registerInputRef={registerInputRef}
                    handleActivate={handleActivate}
                    onCellChange={onCellChange}
                    handleNavigate={handleNavigate}
                    handleFillDownShortcut={handleFillDownShortcut}
                    onPasteGrid={onPasteGrid}
                  />
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
