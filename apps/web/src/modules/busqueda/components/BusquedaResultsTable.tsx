import {
  Download,
  FileSearch,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { DataTable, EmptyState } from "@/components/common";
import { Button } from "@/components/ui/button";
import { type Documento } from "@/modules/documentos";
import { type BusquedaResultsTableProps } from "@/modules/busqueda/components/busqueda-results-table/BusquedaResultsTableProps";
import { useBusquedaResultsTableModel } from "@/modules/busqueda/hooks/busqueda-results-table/useBusquedaResultsTableModel";

export function BusquedaResultsTable({
  items,
  pagination,
  isLoading,
  isFetching,
  errorMessage,
  usedFullText,
  downloadingId,
  onPreview,
  onDownload,
  onBatchDownload,
  onResetFilters,
}: BusquedaResultsTableProps) {
  const m0 = useBusquedaResultsTableModel({
    items,
    isLoading,
    isFetching,
    errorMessage,
    usedFullText,
    downloadingId,
    onPreview,
    onDownload,
    onBatchDownload,
    onResetFilters,
  });
  const { columns } = m0;

  return (
    <DataTable
      columns={columns}
      data={items}
      getRowId={(item) => item.alfrescoNodeId}
      isLoading={isLoading}
      skeletonRows={7}
      errorMessage={errorMessage}
      searchable
      searchPlaceholder="Refinar en esta página..."
      searchClassName="sm:w-56 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2"
      enableRowSelection
      serverPagination={pagination}
      pageSizeOptions={[10, 15, 25, 50]}
      tableClassName="[&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-1.5"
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
                  · <Sparkles className="size-3" /> Full-Text / OCR
                </span>
              )}
            </span>
          )}
        </div>
      }
      selectionActions={(selectedRows, clearSelection) => {
        const downloadable = selectedRows
          .map((row) => row.documento)
          .filter((doc): doc is Documento => Boolean(doc));

        if (downloadable.length === 0) return null;

        return (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-6 gap-1 px-2 text-xs"
            onClick={() => {
              onBatchDownload(downloadable);
              clearSelection();
            }}
          >
            <Download className="size-3" />
            Descargar ({downloadable.length})
          </Button>
        );
      }}
      emptyState={
        <EmptyState
          icon={<FileSearch className="size-9" />}
          title="Sin coincidencias"
          description="Prueba con otras palabras clave o amplía los filtros seleccionados."
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={onResetFilters}
            >
              <RotateCcw className="mr-1.5 size-3.5" />
              Limpiar filtros
            </Button>
          }
        />
      }
    />
  );
}
