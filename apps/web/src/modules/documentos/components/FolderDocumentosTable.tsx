import { Download, FileText } from "lucide-react";
import { DataTable, EmptyState } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Documento } from "@/modules/documentos/types";
import { type FolderDocumentosTableProps } from "@/modules/documentos/components/folder-documentos-table/FolderDocumentosTable.types";
import { useFolderDocumentosTableState } from "@/modules/documentos/hooks/folder-documentos-table/useFolderDocumentosTableState";
import { useFolderDocumentosTableActions } from "@/modules/documentos/hooks/folder-documentos-table/useFolderDocumentosTableActions";

export function FolderDocumentosTable({
  items,
  isLoading,
  errorMessage,
  canModify = true,
  readOnlyReason,
  downloadingId,
  isDeleting,
  onView,
  onDownload,
  onBatchDownload,
  onEditFicha,
  onCatalogar,
  onMove,
  onUploadVersion,
  onViewVersions,
  onDelete,
}: FolderDocumentosTableProps) {
  const m0 = useFolderDocumentosTableState({
    items,
    isLoading,
    errorMessage,
    canModify,
    readOnlyReason,
    downloadingId,
    isDeleting,
    onView,
    onDownload,
    onBatchDownload,
    onEditFicha,
    onCatalogar,
    onMove,
    onUploadVersion,
    onViewVersions,
    onDelete,
  });
  const m1 = useFolderDocumentosTableActions({
    items,
    isLoading,
    errorMessage,
    canModify,
    readOnlyReason,
    downloadingId,
    isDeleting,
    onView,
    onDownload,
    onBatchDownload,
    onEditFicha,
    onCatalogar,
    onMove,
    onUploadVersion,
    onViewVersions,
    onDelete,
  });
  const {
    fichaFilter,
    setFichaFilter,
    conFichaCount,
    sinFichaCount,
    filteredItems,
  } = m0;
  const { columns } = m1;

  return (
    <Card className="gap-0 rounded-none border-0 py-0 shadow-none">
      {!isLoading && sinFichaCount > 0 && (
        <div className="flex flex-col gap-2 border-b border-border/70 bg-muted/20 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {!isLoading && sinFichaCount > 0 && (
              <Badge
                variant="outline"
                className="h-5 border-amber-500/35 bg-amber-500/10 px-1.5 text-[11px] font-medium text-amber-800 tabular-nums dark:text-amber-300"
              >
                {sinFichaCount} sin ficha
              </Badge>
            )}
          </div>

          {!isLoading && sinFichaCount > 0 && conFichaCount > 0 && (
            <div className="inline-flex rounded-md border border-border/80 bg-background p-0.5 text-[11px]">
              {(
                [
                  { key: "all", label: `Todos (${items.length})` },
                  { key: "cataloged", label: `Con ficha (${conFichaCount})` },
                  { key: "uncataloged", label: `Sin ficha (${sinFichaCount})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFichaFilter(opt.key)}
                  className={cn(
                    "rounded px-2 py-0.5 font-medium transition-colors tabular-nums",
                    fichaFilter === opt.key
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <CardContent className="px-3 py-2 [&_.mb-3]:mb-1.5">
        <DataTable
          columns={columns}
          data={filteredItems}
          getRowId={(item) => item.alfrescoNodeId}
          isLoading={isLoading}
          skeletonRows={5}
          errorMessage={errorMessage}
          searchable
          searchPlaceholder="Filtrar archivos..."
          searchClassName="sm:w-56 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2"
          enableRowSelection
          initialPageSize={15}
          pageSizeOptions={[10, 15, 25, 50]}
          showColumnToggle={false}
          containerClassName="[&_[data-slot=table-container]]:rounded-none [&_[data-slot=table-container]]:border-0"
          tableClassName="[&_thead]:bg-transparent [&_th]:h-8 [&_th_button]:normal-case [&_th_button]:tracking-normal [&_th_button]:text-xs [&_th_button]:font-medium [&_th]:px-3 [&_th]:text-xs [&_th]:font-medium [&_th]:normal-case [&_th]:tracking-normal [&_td]:px-3 [&_td]:py-1.5"
          onRowClick={onView}
          selectionActions={(selectedRows, clearSelection) => {
            const downloadable = selectedRows
              .map((row) => row.documento)
              .filter((doc): doc is Documento => Boolean(doc));

            if (downloadable.length === 0) return null;

            const skippedCount = selectedRows.length - downloadable.length;

            return (
              <div className="flex items-center gap-2">
                {skippedCount > 0 && (
                  <span className="text-[11px] text-muted-foreground">
                    ({skippedCount} sin ficha omitido
                    {skippedCount === 1 ? "" : "s"})
                  </span>
                )}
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
              </div>
            );
          }}
          emptyState={
            <EmptyState
              icon={<FileText className="size-9" />}
              title="Carpeta sin documentos"
              description="Aún no hay archivos cargados en esta carpeta de Alfresco."
            />
          }
        />
      </CardContent>
    </Card>
  );
}
