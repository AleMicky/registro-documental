import { useEffect, useMemo, useState } from "react";
import { useTable } from "@tanstack/react-table";
import { Checkbox } from "@/components/ui/checkbox";
import {
  dataTableFeatures,
  type ColumnVisibilityState,
  type DataTableColumnDef,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from "@/components/common/data-table/features";
import {
  EMPTY_ARRAY,
  type DataTableProps,
} from "@/components/common/data-table/data-table/DataTableProps";

export function useDataTableModel<TData extends RowData>({
  columns,
  data,
  getRowId,
  initialColumnVisibility,
  enableSorting = true,
  initialSorting,
  manualSorting = false,
  sorting: controlledSorting,
  onSortingChange,
  serverPagination,
  enableClientPagination,
  initialPageSize = 10,
  enableRowSelection = false,
  rowSelection: controlledRowSelection,
  onRowSelectionChange,
  onSelectedRowsChange,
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
              checked={
                allSelected ? true : someSelected ? "indeterminate" : false
              }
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

  return {
    stableData,
    useClientPagination,
    globalFilter,
    setGlobalFilter,
    rowSelection,
    table,
    selectedRows,
    clearSelection,
  };
}
