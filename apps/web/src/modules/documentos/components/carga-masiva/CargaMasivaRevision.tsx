import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type { CargaMasivaSpreadsheetProps } from "../carga-masiva-spreadsheet/CargaMasivaSpreadsheetProps";
import { CargaMasivaDeshacer } from "./CargaMasivaDeshacer";
import { CargaMasivaIa } from "./CargaMasivaIa";
import { CargaMasivaMismoValor } from "./CargaMasivaMismoValor";
import { CargaMasivaPendientes } from "./CargaMasivaPendientes";
import { CargaMasivaProgressBar } from "./CargaMasivaProgressBar";
import { CargaMasivaSpreadsheet } from "./CargaMasivaSpreadsheet";

interface Props extends Omit<CargaMasivaSpreadsheetProps, "rows"> {
  onRemoveSelected: () => void;
  rows: CargaMasivaSpreadsheetProps["rows"];
  visibleRows: CargaMasivaSpreadsheetProps["rows"];
  tipos: CatTipoDocumental[];
  /** Ya registradas, que se pueden quitar de la lista. */
  registradas: number;
  onShowAll: () => void;
  onClearCompleted: () => void;
  onApplyValue: Parameters<typeof CargaMasivaMismoValor>[0]["onApply"];
}

/** La grilla con su barra; durante el registro queda de solo lectura. */
export function CargaMasivaRevision({
  rows,
  visibleRows,
  registradas,
  onShowAll,
  onApplyValue,
  onClearCompleted,
  onRemoveSelected,
  ...grilla
}: Props) {
  const { columns, tipos, errorsMap, selectedIds, isUploading } = grilla;

  return (
    <>
      {!isUploading && (
        <CargaMasivaIa visibleRows={visibleRows} selectedIds={selectedIds} />
      )}
      {isUploading ? (
        <CargaMasivaProgressBar />
      ) : (
        <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/70 px-4 py-2">
          {selectedIds.size > 0 ? (
            <>
              <CargaMasivaMismoValor
                columns={columns}
                tipos={tipos}
                selectedCount={selectedIds.size}
                onApply={onApplyValue}
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 gap-1.5 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={onRemoveSelected}
              >
                <Trash2 className="size-3.5" />
                Quitar marcadas
              </Button>
            </>
          ) : (
            <>
              <CargaMasivaPendientes
                rows={rows}
                columns={columns}
                errorsMap={errorsMap}
                onShowAll={onShowAll}
              />
              {rows.length > 1 && (
                <p className="text-[11px] text-muted-foreground">
                  Marca filas para ponerles el mismo valor o quitarlas.
                </p>
              )}
            </>
          )}
          <CargaMasivaDeshacer />
          {registradas > 0 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5 px-2.5 text-xs text-muted-foreground"
              onClick={onClearCompleted}
            >
              <Trash2 className="size-3.5" />
              Limpiar registradas ({registradas})
            </Button>
          )}
        </div>
      )}

      <CargaMasivaSpreadsheet {...grilla} rows={visibleRows} />
    </>
  );
}
