import { useTable } from "@tanstack/react-table";
import { Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useCargaMasivaSpreadsheetModel } from "../../hooks/carga-masiva-spreadsheet/useCargaMasivaSpreadsheetModel";
import { anchoColumna } from "../../utils/carga-masiva.utils/anchoColumna";
import type { CargaMasivaSpreadsheetProps } from "../carga-masiva-spreadsheet/CargaMasivaSpreadsheetProps";
import {
  createGridColumns,
  gridFeatures,
} from "../carga-masiva-spreadsheet/grid-columns";
import { GridContext } from "../carga-masiva-spreadsheet/grid-context";

export function CargaMasivaSpreadsheet(props: CargaMasivaSpreadsheetProps) {
  const {
    rows,
    columns: bulkColumns,
    errorsMap,
    selectedIds,
    onSelectionChange,
    tipos,
    isUploading,
    onCellChange,
    onRemoveRow,
    onRemoveSelected,
    onPasteGrid,
  } = props;
  const model = useCargaMasivaSpreadsheetModel(props);
  const columns = useMemo(() => createGridColumns(bulkColumns), [bulkColumns]);
  const rowSelection = useMemo(
    () => Object.fromEntries([...selectedIds].map((id) => [id, true as const])),
    [selectedIds],
  );

  const table = useTable({
    features: gridFeatures,
    columns,
    data: rows,
    getRowId: (row) => row.id,
    state: { rowSelection },
    enableRowSelection: (row) =>
      !isUploading &&
      row.original.status !== "uploading" &&
      row.original.status !== "success",
    onRowSelectionChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(rowSelection) : updater;
      onSelectionChange(new Set(Object.keys(next).filter((id) => next[id])));
    },
  });

  return (
    <GridContext.Provider
      value={{
        errorsMap,
        tipos,
        isUploading,
        model,
        onCellChange,
        onPasteGrid,
        onRemoveRow,
      }}
    >
      <div className="overflow-hidden rounded-lg border border-border/80 bg-card shadow-2xs">
        {selectedIds.size > 0 && !isUploading && (
          <div className="flex justify-end border-b border-border/80 bg-muted/30 px-3 py-1.5">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-6 gap-1 px-2 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={onRemoveSelected}
            >
              <Trash2 className="size-3" />
              Quitar marcadas ({selectedIds.size})
            </Button>
          </div>
        )}

        <div className="*:data-[slot=table-container]:max-h-[max(320px,calc(100vh-420px))] *:data-[slot=table-container]:overflow-auto *:data-[slot=table-container]:rounded-none *:data-[slot=table-container]:border-0">
          <Table className="w-max min-w-full border-separate border-spacing-0 text-xs">
            <TableHeader className="sticky top-0 z-20 bg-muted">
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id}>
                  {group.headers.map((header) => {
                    const meta = header.column.columnDef.meta;
                    return (
                      <TableHead
                        key={header.id}
                        className={cn(
                          "h-7 border-r border-b border-border/80 bg-muted p-0 tracking-normal text-foreground/90 normal-case",
                          meta?.className,
                          meta?.className?.includes("sticky") && "z-30",
                        )}
                        style={
                          meta?.bulk && {
                            minWidth: anchoColumna(meta.bulk, rows, tipos),
                          }
                        }
                      >
                        <table.FlexRender header={header} />
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={bulkColumns.length + 4}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No hay filas que coincidan con el filtro seleccionado.
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() ? "selected" : undefined}
                    className="group"
                  >
                    {row.getAllCells().map((cell) => {
                      const meta = cell.column.columnDef.meta;
                      return (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            "h-7 border-r border-b border-border/70 p-0",
                            meta?.className,
                            meta?.className?.includes("sticky") &&
                              "z-[15] bg-card group-hover:bg-muted group-data-[state=selected]:bg-muted",
                          )}
                        >
                          <table.FlexRender cell={cell} />
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </GridContext.Provider>
  );
}
