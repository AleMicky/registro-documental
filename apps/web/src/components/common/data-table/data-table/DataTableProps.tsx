import { type ReactNode } from "react";
import { type ServerPaginationConfig } from "@/components/common/data-table/DataTablePagination";
import {
  type ColumnVisibilityState,
  type DataTableColumnDef,
  type DataTableRow,
  type OnChangeFn,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from "@/components/common/data-table/features";

export const EMPTY_ARRAY: never[] = [];

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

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
