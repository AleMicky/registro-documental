import { Download, FileText } from "lucide-react";
import { DataTable, EmptyState } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  EXPLORER_TABLE_CLASS,
  EXPLORER_TABLE_CONTAINER_CLASS,
} from "@/modules/documentos/components/documentos-page/table-styles";
import { type DocumentosTableProps } from "@/modules/documentos/components/documentos-table/DocumentosTableProps";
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
  onGoToFolder,
  onDownload,
  onBatchDownload,
  onUploadVersion,
  onViewVersions,
  onOpenFlujo,
  onDelete,
}: DocumentosTableProps) {
  const m1 = useDocumentosTableActions({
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
    onGoToFolder,
    onDownload,
    onBatchDownload,
    onUploadVersion,
    onViewVersions,
    onOpenFlujo,
    onDelete,
  });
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
      showColumnToggle={false}
      containerClassName={EXPLORER_TABLE_CONTAINER_CLASS}
      tableClassName={EXPLORER_TABLE_CLASS}
      onRowClick={onPreview}
      serverPagination={
        meta && onPageChange ? { meta, onPageChange } : undefined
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
