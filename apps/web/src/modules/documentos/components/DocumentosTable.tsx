import { Download } from "lucide-react";
import { type ComponentProps, useMemo, useState } from "react";
import { DataTable } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  EXPLORER_TABLE_CLASS,
  EXPLORER_TABLE_CONTAINER_CLASS,
} from "@/modules/documentos/components/documentos-page/table-styles";
import {
  escribirOrden,
  leerOrden,
} from "@/modules/documentos/utils/documentos-filtros.utils";
import type { Documento } from "@/modules/documentos/types";
import { type DocumentosTableProps } from "@/modules/documentos/components/documentos-table/DocumentosTableProps";
import { useDocumentosTableActions } from "@/modules/documentos/hooks/documentos-table/useDocumentosTableActions";

const PAGE_SIZE_OPTIONS = [15, 30, 50, 100];

type RowSelection = NonNullable<
  ComponentProps<typeof DataTable<Documento>>["rowSelection"]
>;

const SIN_SELECCION: RowSelection = {};

export function DocumentosTable(props: DocumentosTableProps) {
  const {
    items,
    meta,
    isLoading = false,
    errorMessage,
    emptyState,
    selectionScope = "",
    orden = "",
    onOrdenChange,
    onPageChange,
    onPageSizeChange,
    onPreview,
    onBatchDownload,
  } = props;
  const { columns } = useDocumentosTableActions(props);

  const sorting = useMemo(() => {
    const columna = leerOrden(orden);
    return columna ? [columna] : [];
  }, [orden]);

  // Solo se pueden descargar las filas visibles: la selección no sobrevive a
  // un cambio de página o de filtros.
  const [selection, setSelection] = useState({
    scope: selectionScope,
    rows: SIN_SELECCION,
  });
  const rowSelection =
    selection.scope === selectionScope ? selection.rows : SIN_SELECCION;

  return (
    <DataTable
      columns={columns}
      data={items}
      getRowId={(row) => row.id}
      isLoading={isLoading}
      skeletonRows={8}
      errorMessage={errorMessage}
      manualSorting
      sorting={sorting}
      onSortingChange={(updater) => {
        const next = typeof updater === "function" ? updater(sorting) : updater;
        onOrdenChange?.(escribirOrden(next[0]));
      }}
      enableRowSelection
      rowSelection={rowSelection}
      onRowSelectionChange={(updater) =>
        setSelection({
          scope: selectionScope,
          rows: typeof updater === "function" ? updater(rowSelection) : updater,
        })
      }
      showColumnToggle={false}
      containerClassName={EXPLORER_TABLE_CONTAINER_CLASS}
      tableClassName={EXPLORER_TABLE_CLASS}
      onRowClick={onPreview}
      serverPagination={
        meta && onPageChange
          ? {
              meta,
              onPageChange,
              onPageSizeChange,
              pageSizeOptions: PAGE_SIZE_OPTIONS,
            }
          : undefined
      }
      selectionActions={(selectedRows, clearSelection) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-6 gap-1 px-2 text-xs"
          onClick={() => {
            onBatchDownload(selectedRows);
            clearSelection();
          }}
        >
          <Download className="size-3" />
          Descargar ({selectedRows.length})
        </Button>
      )}
      emptyState={emptyState}
    />
  );
}
