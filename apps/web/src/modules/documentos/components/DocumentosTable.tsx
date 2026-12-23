import { Download, FileText } from "lucide-react";
import { DataTable, EmptyState } from "@/components/common";
import { Button } from "@/components/ui/button";
import { type DocumentosTableProps } from "@/modules/documentos/components/documentos-table/DocumentosTableProps";
import { useDocumentosTableState } from "@/modules/documentos/hooks/documentos-table/useDocumentosTableState";
import { useDocumentosTableActions } from "@/modules/documentos/hooks/documentos-table/useDocumentosTableActions";

export function DocumentosTable({
  items,
  meta,
  isLoading = false,
  errorMessage,
  onPageChange,
  downloadingId,
  isDeleting,
  onPreview,
  onEditFicha,
  onMove,
  onDownload,
  onBatchDownload,
  onUploadVersion,
  onViewVersions,
  onOpenFlujo,
  onDelete,
}: DocumentosTableProps) {
  const m0 = useDocumentosTableState();
  const m1 = useDocumentosTableActions(
    {
      items,
      meta,
      isLoading,
      errorMessage,
      onPageChange,
      downloadingId,
      isDeleting,
      onPreview,
      onEditFicha,
      onMove,
      onDownload,
      onBatchDownload,
      onUploadVersion,
      onViewVersions,
      onOpenFlujo,
      onDelete,
    },
    m0,
  );
  const { puedeDescargar } = m0;
  const { columns } = m1;

  return (
    <DataTable
      columns={columns}
      data={items}
      getRowId={(row) => row.id}
      isLoading={isLoading}
      skeletonRows={8}
      errorMessage={errorMessage}
      enableRowSelection
      tableClassName="[&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-1.5"
      onRowClick={onPreview}
      serverPagination={
        meta && onPageChange ? { meta, onPageChange } : undefined
      }
      selectionActions={
        puedeDescargar
          ? (selectedRows, clearSelection) => (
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
            )
          : undefined
      }
      emptyState={
        <EmptyState
          icon={<FileText className="size-9" />}
          title="No se encontraron documentos"
          description="Sube un archivo para registrarlo en PostgreSQL y almacenarlo en Alfresco."
        />
      }
    />
  );
}
