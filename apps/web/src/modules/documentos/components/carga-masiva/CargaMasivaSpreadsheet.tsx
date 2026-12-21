import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  Clock,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import type {
  BulkColumnDef,
  BulkRowErrorsMap,
  BulkRowItem,
} from "../../types";
import { isColumnApplicableToRow } from "../../utils/carga-masiva.utils";
import { getFileTypeVisual } from "../../utils/file.utils";
import { SpreadsheetCell } from "./SpreadsheetCell";

interface CargaMasivaSpreadsheetProps {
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
        const locked = isUploading || row.status === "success" || row.status === "uploading";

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
      onFillDown(rowIndex, colIndex, selectedIds.size > 0 ? "selected" : "below");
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

              {/* Columnas editables (estándar + metadatos dinámicos) */}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "h-8 border-r border-b border-border/80 px-2 font-semibold text-foreground/90 select-none",
                    col.widthClass,
                    col.kind === "meta" && "bg-primary/[0.04]",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate" title={col.label}>
                      {col.label}
                      {col.required && (
                        <span className="ml-0.5 text-destructive">*</span>
                      )}
                    </span>
                    {col.kind === "meta" && (
                      <span className="shrink-0 rounded bg-primary/10 px-1 py-0.2 font-mono text-[9px] font-medium text-primary">
                        META
                      </span>
                    )}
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
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
