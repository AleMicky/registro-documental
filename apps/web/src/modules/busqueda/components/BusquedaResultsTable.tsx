import {
  Download,
  Loader2,
} from "lucide-react";
import { DataTable } from "@/components/common";
import { Button } from "@/components/ui/button";
import { type BusquedaResultsTableProps } from "@/modules/busqueda/components/busqueda-results-table/BusquedaResultsTableProps";
import { PAGE_SIZE_OPTIONS } from "@/modules/busqueda/constants/busqueda-url";
import { useBusquedaResultsTableModel } from "@/modules/busqueda/hooks/busqueda-results-table/useBusquedaResultsTableModel";

/** En pantallas estrechas cada fila se apila como una tarjeta. */
const TARJETAS_EN_MOVIL =
  "max-md:block max-md:[&_tbody]:block max-md:[&_thead]:hidden max-md:[&_tbody_tr]:flex max-md:[&_tbody_tr]:flex-wrap max-md:[&_tbody_tr]:items-center max-md:[&_tbody_tr]:py-1.5 max-md:[&_td]:py-1";

export function BusquedaResultsTable(props: BusquedaResultsTableProps) {
  const { columns } = useBusquedaResultsTableModel(props);
  const {
    items,
    pagination,
    isLoading,
    isFetching,
    errorMessage,
    usedFullText,
    truncado,
    sinResultados,
    orden,
    downloadingId,
    onPreview,
    onBatchDownload,
  } = props;

  return (
    <DataTable
      columns={columns}
      data={items}
      getRowId={(item) => item.alfrescoNodeId}
      isLoading={isLoading}
      skeletonRows={7}
      errorMessage={errorMessage}
      enableSorting={false}
      enableRowSelection
      serverPagination={pagination}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      tableClassName={`[&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-2 ${TARJETAS_EN_MOVIL}`}
      onRowClick={onPreview}
      toolbarLeft={
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {isFetching && !isLoading ? (
            <span className="inline-flex items-center gap-1.5 text-primary">
              <Loader2 className="size-3 animate-spin" />
              Buscando...
            </span>
          ) : (
            <span className="tabular-nums">
              <span className="font-medium text-foreground">
                {pagination?.meta.total ?? items.length}
              </span>{" "}
              resultado(s)
              {usedFullText && (
                <span className="ml-1.5 inline-flex items-center gap-1 text-sky-700 dark:text-sky-300">
                  · Incluye contenido (OCR)
                </span>
              )}
              {truncado && (
                <span className="ml-1.5">
                  · Hay más archivos: acota con palabras, un sitio u otro filtro
                </span>
              )}
            </span>
          )}
        </div>
      }
      toolbarRight={orden}
      selectionActions={(selectedRows, clearSelection) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-6 gap-1 px-2 text-xs"
          disabled={downloadingId !== null}
          onClick={() => {
            onBatchDownload(selectedRows);
            clearSelection();
          }}
        >
          <Download className="size-3" />
          Descargar ({selectedRows.length})
        </Button>
      )}
      emptyState={sinResultados}
    />
  );
}
