import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type { BulkFilterMode } from "../../types";
import type { CargaMasivaSpreadsheetProps } from "../carga-masiva-spreadsheet/CargaMasivaSpreadsheetProps";
import { CargaMasivaDeshacer } from "./CargaMasivaDeshacer";
import { CargaMasivaMismoValor } from "./CargaMasivaMismoValor";
import { CargaMasivaPendientes } from "./CargaMasivaPendientes";
import { type BulkCounts, CargaMasivaProgressBar } from "./CargaMasivaProgressBar";
import { CargaMasivaSpreadsheet } from "./CargaMasivaSpreadsheet";

interface Props extends Omit<CargaMasivaSpreadsheetProps, "rows"> {
  rows: CargaMasivaSpreadsheetProps["rows"];
  visibleRows: CargaMasivaSpreadsheetProps["rows"];
  tipos: CatTipoDocumental[];
  counts: BulkCounts;
  filterMode: BulkFilterMode;
  onFilterModeChange: (mode: BulkFilterMode) => void;
  onClearCompleted: () => void;
  onApplyValue: Parameters<typeof CargaMasivaMismoValor>[0]["onApply"];
}

/** La grilla con su barra; durante el registro queda de solo lectura. */
export function CargaMasivaRevision({
  rows,
  visibleRows,
  counts,
  filterMode,
  onFilterModeChange,
  onApplyValue,
  onClearCompleted,
  ...grilla
}: Props) {
  const { columns, tipos, errorsMap, selectedIds, isUploading } = grilla;

  return (
    <>
      <CargaMasivaProgressBar
        totalCount={rows.length}
        counts={counts}
        filterMode={filterMode}
        onFilterModeChange={onFilterModeChange}
      >
        {!isUploading && (
          <>
            <CargaMasivaPendientes
              rows={rows}
              columns={columns}
              errorsMap={errorsMap}
              onShowAll={() => onFilterModeChange("all")}
            />
            {selectedIds.size > 0 ? (
              <CargaMasivaMismoValor
                columns={columns}
                tipos={tipos}
                selectedCount={selectedIds.size}
                onApply={onApplyValue}
              />
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Marca filas para ponerles el mismo valor o quitarlas.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 empty:hidden">
              <CargaMasivaDeshacer />
              {counts.success > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 gap-1.5 px-2.5 text-xs text-muted-foreground"
                  onClick={onClearCompleted}
                >
                  <Trash2 className="size-3.5" />
                  Limpiar registradas ({counts.success})
                </Button>
              )}
            </div>
          </>
        )}
      </CargaMasivaProgressBar>

      <CargaMasivaSpreadsheet {...grilla} rows={visibleRows} />
    </>
  );
}
