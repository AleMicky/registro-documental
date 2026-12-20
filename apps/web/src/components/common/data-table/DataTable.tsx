import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTable } from "@tanstack/react-table";
import { SearchX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ErrorAlert } from "../ErrorAlert";
import { SearchInput } from "../SearchInput";
import { TableSkeleton } from "../TableSkeleton";
import {
  DataTablePagination,
  type ServerPaginationConfig,
} from "./DataTablePagination";
import { DataTableViewOptions } from "./DataTableViewOptions";
import {
  dataTableFeatures,
  type ColumnVisibilityState,
  type DataTableColumnDef,
  type DataTableRow,
  type OnChangeFn,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from "./features";

const EMPTY_ARRAY: never[] = [];
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export interface DataTableProps<TData extends RowData> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: DataTableColumnDef<TData, any>[];
  data: TData[];
  getRowId?: (originalRow: TData, index: number) => string;

  /** Estados de carga, error y vacío */
  isLoading?: boolean;
  skeletonRows?: number;
  errorMessage?: string | null;
  emptyState?: ReactNode;
  noResultsMessage?: string;

  /** Búsqueda rápida integrada en cliente */
  searchable?: boolean;
  searchPlaceholder?: string;
  searchClassName?: string;

  /** Visibilidad de columnas */
  showColumnToggle?: boolean;
  initialColumnVisibility?: ColumnVisibilityState;

  /** Ordenamiento */
  enableSorting?: boolean;
  initialSorting?: SortingState;
  manualSorting?: boolean;
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;

  /** Paginación dual: servidor o cliente */
  serverPagination?: ServerPaginationConfig;
  enableClientPagination?: boolean;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  alwaysShowPagination?: boolean;

  /** Selección múltiple de filas */
  enableRowSelection?: boolean | ((row: DataTableRow<TData>) => boolean);
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  onSelectedRowsChange?: (rows: TData[]) => void;
  selectionActions?: (
    selectedRows: TData[],
    clearSelection: () => void,
  ) => ReactNode;

  /** Slots de barra de herramientas y eventos */
  toolbarLeft?: ReactNode;
  toolbarRight?: ReactNode;
  onRowClick?: (row: TData) => void;
  getRowClassName?: (row: TData) => string | undefined;
  tableClassName?: string;
  containerClassName?: string;
}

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
  const stableData = data.length > 0 ? data : (EMPTY_ARRAY as TData[]);
  const useClientPagination = enableClientPagination ?? !serverPagination;

  const [internalSorting, setInternalSorting] = useState<SortingState>(
    () => initialSorting ?? [],
  );
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>(() => initialColumnVisibility ?? {});
  const [internalRowSelection, setInternalRowSelection] =
    useState<RowSelectionState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  const sorting = controlledSorting ?? internalSorting;
  const handleSortingChange = onSortingChange ?? setInternalSorting;
  const rowSelection = controlledRowSelection ?? internalRowSelection;
  const handleRowSelectionChange =
    onRowSelectionChange ?? setInternalRowSelection;

  const resolvedColumns = useMemo<DataTableColumnDef<TData>[]>(() => {
    if (!enableRowSelection) return columns;

    const selectionColumn: DataTableColumnDef<TData> = {
      id: "__select__",
      enableSorting: false,
      enableHiding: false,
      enableGlobalFilter: false,
      meta: {
        className: "w-10 px-3",
      },
      header: ({ table }) => {
        const allSelected = table.getIsAllPageRowsSelected();
        const someSelected = table.getIsSomePageRowsSelected();
        return (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={(checked) =>
                table.toggleAllPageRowsSelected(Boolean(checked))
              }
              aria-label="Seleccionar todas las filas"
            />
          </div>
        );
      },
      cell: ({ row }) => (
        <div
          className="flex items-center justify-center"
          onClick={(event) => event.stopPropagation()}
        >
          <Checkbox
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            onCheckedChange={(checked) => row.toggleSelected(Boolean(checked))}
            aria-label="Seleccionar fila"
          />
        </div>
      ),
    };

    return [selectionColumn, ...columns];
  }, [columns, enableRowSelection]);

  const table = useTable({
    features: dataTableFeatures,
    data: stableData,
    columns: resolvedColumns,
    getRowId,
    enableSorting,
    manualSorting,
    enableRowSelection,
    manualPagination: Boolean(serverPagination) || !useClientPagination,
    rowCount: serverPagination?.meta.total,
    globalFilterFn: "includesString",
    getColumnCanGlobalFilter: (column) =>
      column.id !== "__select__" &&
      column.id !== "actions" &&
      Boolean(column.accessorFn),
    state: {
      sorting,
      globalFilter,
      columnVisibility,
      rowSelection,
      pagination,
    },
    onSortingChange: handleSortingChange,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: handleRowSelectionChange,
    onPaginationChange: setPagination,
  });

  const selectedRows = useMemo(
    () =>
      enableRowSelection
        ? table.getSelectedRowModel().rows.map((row) => row.original)
        : (EMPTY_ARRAY as TData[]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enableRowSelection, rowSelection, stableData],
  );

  useEffect(() => {
    if (onSelectedRowsChange && enableRowSelection) {
      onSelectedRowsChange(selectedRows);
    }
  }, [enableRowSelection, onSelectedRowsChange, selectedRows]);

  const clearSelection = () => {
    table.resetRowSelection(true);
  };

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
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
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
