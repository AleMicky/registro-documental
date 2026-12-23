import { SearchX, X } from "lucide-react";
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
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { SearchInput } from "@/components/common/SearchInput";
import { TableSkeleton } from "@/components/common/TableSkeleton";
import { DataTablePagination } from "@/components/common/data-table/DataTablePagination";
import { DataTableViewOptions } from "@/components/common/data-table/DataTableViewOptions";
import { type RowData } from "@/components/common/data-table/features";
import {
  DEFAULT_PAGE_SIZE_OPTIONS,
  type DataTableProps,
} from "@/components/common/data-table/data-table/DataTableProps";
import { useDataTableModel } from "@/components/common/data-table/data-table/useDataTableModel";

export { type DataTableProps } from "@/components/common/data-table/data-table/DataTableProps";

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  isLoading = false,
  skeletonRows = 5,
  errorMessage,
  emptyState,
  noResultsMessage = "No se encontraron registros que coincidan con la búsqueda.",
  searchable = false,
  searchPlaceholder = "Buscar en la tabla...",
  searchClassName,
  showColumnToggle = true,
  initialColumnVisibility,
  enableSorting = true,
  initialSorting,
  manualSorting = false,
  sorting: controlledSorting,
  onSortingChange,
  serverPagination,
  enableClientPagination,
  initialPageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  alwaysShowPagination = false,
  enableRowSelection = false,
  rowSelection: controlledRowSelection,
  onRowSelectionChange,
  onSelectedRowsChange,
  selectionActions,
  toolbarLeft,
  toolbarRight,
  onRowClick,
  getRowClassName,
  tableClassName,
  containerClassName,
}: DataTableProps<TData>) {
  const m0 = useDataTableModel({
    columns,
    data,
    getRowId,
    isLoading,
    skeletonRows,
    errorMessage,
    emptyState,
    noResultsMessage,
    searchable,
    searchPlaceholder,
    searchClassName,
    showColumnToggle,
    initialColumnVisibility,
    enableSorting,
    initialSorting,
    manualSorting,
    sorting: controlledSorting,
    onSortingChange,
    serverPagination,
    enableClientPagination,
    initialPageSize,
    pageSizeOptions,
    alwaysShowPagination,
    enableRowSelection,
    rowSelection: controlledRowSelection,
    onRowSelectionChange,
    onSelectedRowsChange,
    selectionActions,
    toolbarLeft,
    toolbarRight,
    onRowClick,
    getRowClassName,
    tableClassName,
    containerClassName,
  });
  const {
    stableData,
    useClientPagination,
    globalFilter,
    setGlobalFilter,
    rowSelection,
    table,
    selectedRows,
    clearSelection,
  } = m0;

  if (isLoading) {
    return <TableSkeleton rows={skeletonRows} />;
  }

  if (errorMessage) {
    return <ErrorAlert message={errorMessage} />;
  }

  if (stableData.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  const visibleRows = table.getRowModel().rows;
  const visibleColumnCount = table.getVisibleLeafColumns().length;
  const hideableCount = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide()).length;
  const shouldShowColumnToggle = showColumnToggle && hideableCount > 0;
  const selectedCount = Object.values(rowSelection).filter(Boolean).length;

  const hasToolbar =
    searchable ||
    shouldShowColumnToggle ||
    Boolean(toolbarLeft) ||
    Boolean(toolbarRight);

  return (
    <div className={cn("w-full", containerClassName)}>
      {hasToolbar && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            {searchable && (
              <SearchInput
                value={globalFilter}
                onChange={(value) => {
                  setGlobalFilter(value);
                  table.setPageIndex(0);
                }}
                placeholder={searchPlaceholder}
                className={cn("sm:w-64", searchClassName)}
              />
            )}
            {toolbarLeft}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {toolbarRight}
            {shouldShowColumnToggle && <DataTableViewOptions table={table} />}
          </div>
        </div>
      )}

      {enableRowSelection && selectedCount > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground tabular-nums">
              {selectedCount} fila(s) seleccionada(s)
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={clearSelection}
            >
              <X className="size-3" />
              Limpiar
            </Button>
          </div>
          {selectionActions && (
            <div className="flex flex-wrap items-center gap-2">
              {selectionActions(selectedRows, clearSelection)}
            </div>
          )}
        </div>
      )}

      <Table className={tableClassName}>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const meta = header.column.columnDef.meta;
                return (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    className={cn(meta?.className, meta?.headerClassName)}
                  >
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {visibleRows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={Math.max(1, visibleColumnCount)}
                className="h-28 text-center"
              >
                <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <SearchX className="size-5 opacity-70" />
                  <p className="text-xs">{noResultsMessage}</p>
                  {globalFilter && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setGlobalFilter("")}
                    >
                      Limpiar búsqueda
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ) : (
            visibleRows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                onClick={
                  onRowClick ? () => onRowClick(row.original) : undefined
                }
                className={cn(
                  onRowClick && "cursor-pointer",
                  getRowClassName?.(row.original),
                )}
              >
                {row.getVisibleCells().map((cell) => {
                  const meta = cell.column.columnDef.meta;
                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(meta?.className, meta?.cellClassName)}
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

      {(serverPagination || useClientPagination) && (
        <DataTablePagination
          table={table}
          serverPagination={serverPagination}
          pageSizeOptions={pageSizeOptions}
          selectedCount={selectedCount}
          alwaysShow={alwaysShowPagination}
        />
      )}
    </div>
  );
}
