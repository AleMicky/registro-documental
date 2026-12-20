import type { ReactTable } from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PaginationMeta } from "@/types/pagination.types";
import type { DataTableFeatures, RowData } from "./features";

export interface ServerPaginationConfig {
  meta: PaginationMeta;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
  pageSizeOptions?: number[];
}

interface DataTablePaginationProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData>;
  serverPagination?: ServerPaginationConfig;
  pageSizeOptions: number[];
  selectedCount?: number;
  alwaysShow?: boolean;
}

export function DataTablePagination<TData extends RowData>({
  table,
  serverPagination,
  pageSizeOptions,
  selectedCount = 0,
  alwaysShow = false,
}: DataTablePaginationProps<TData>) {
  if (serverPagination) {
    const { meta, onPageChange, onPageSizeChange } = serverPagination;
    const options = serverPagination.pageSizeOptions ?? pageSizeOptions;

    if (!alwaysShow && meta.totalPages <= 1 && !onPageSizeChange && selectedCount === 0) {
      return null;
    }

    const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
    const to = Math.min(meta.page * meta.limit, meta.total);

    return (
      <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-4 text-xs text-muted-foreground sm:flex-row">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
          <span>
            Mostrando{" "}
            <span className="font-medium text-foreground">
              {from}–{to}
            </span>{" "}
            de <span className="font-medium text-foreground">{meta.total}</span>{" "}
            registros · Página{" "}
            <span className="font-medium text-foreground">{meta.page}</span> de{" "}
            <span className="font-medium text-foreground">
              {Math.max(1, meta.totalPages)}
            </span>
          </span>
          {selectedCount > 0 && (
            <span className="font-medium text-primary">
              · {selectedCount} seleccionada(s)
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onPageSizeChange && (
            <div className="flex items-center gap-1.5">
              <span>Filas</span>
              <Select
                value={String(meta.limit)}
                onValueChange={(value) => onPageSizeChange(Number(value))}
              >
                <SelectTrigger size="sm" className="h-8 w-[70px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {options.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {meta.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              {meta.totalPages > 2 && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8"
                  disabled={meta.page <= 1}
                  onClick={() => onPageChange(1)}
                  aria-label="Primera página"
                >
                  <ChevronsLeft className="size-4" />
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1 px-2.5"
                disabled={meta.page <= 1}
                onClick={() => onPageChange(Math.max(1, meta.page - 1))}
              >
                <ChevronLeft className="size-3.5" />
                Anterior
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1 px-2.5"
                disabled={meta.page >= meta.totalPages}
                onClick={() =>
                  onPageChange(Math.min(meta.totalPages, meta.page + 1))
                }
              >
                Siguiente
                <ChevronRight className="size-3.5" />
              </Button>

              {meta.totalPages > 2 && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => onPageChange(meta.totalPages)}
                  aria-label="Última página"
                >
                  <ChevronsRight className="size-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Paginación en cliente
  const totalRows = table.getFilteredRowModel().rows.length;
  const pageCount = table.getPageCount();
  const { pageIndex, pageSize } = table.state.pagination;
  const minPageSize = Math.min(...pageSizeOptions);

  if (
    !alwaysShow &&
    pageCount <= 1 &&
    totalRows <= minPageSize &&
    selectedCount === 0
  ) {
    return null;
  }

  const from = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min((pageIndex + 1) * pageSize, totalRows);

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-4 text-xs text-muted-foreground sm:flex-row">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
        <span>
          Mostrando{" "}
          <span className="font-medium text-foreground">
            {from}–{to}
          </span>{" "}
          de <span className="font-medium text-foreground">{totalRows}</span>{" "}
          registros
          {pageCount > 1 && (
            <>
              {" "}
              · Página{" "}
              <span className="font-medium text-foreground">
                {pageIndex + 1}
              </span>{" "}
              de <span className="font-medium text-foreground">{pageCount}</span>
            </>
          )}
        </span>
        {selectedCount > 0 && (
          <span className="font-medium text-primary">
            · {selectedCount} seleccionada(s)
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {totalRows > minPageSize && (
          <div className="flex items-center gap-1.5">
            <span>Filas</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => table.setPageSize(Number(value))}
            >
              <SelectTrigger size="sm" className="h-8 w-[70px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {pageCount > 1 && (
          <div className="flex items-center gap-1.5">
            {pageCount > 2 && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.setPageIndex(0)}
                aria-label="Primera página"
              >
                <ChevronsLeft className="size-4" />
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1 px-2.5"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft className="size-3.5" />
              Anterior
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1 px-2.5"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              Siguiente
              <ChevronRight className="size-3.5" />
            </Button>

            {pageCount > 2 && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                disabled={!table.getCanNextPage()}
                onClick={() => table.setPageIndex(pageCount - 1)}
                aria-label="Última página"
              >
                <ChevronsRight className="size-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
