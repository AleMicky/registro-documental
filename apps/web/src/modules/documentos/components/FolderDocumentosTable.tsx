import { Download } from "lucide-react";
import { DataTable } from "@/components/common";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  EXPLORER_TABLE_CLASS,
  EXPLORER_TABLE_CONTAINER_CLASS,
} from "@/modules/documentos/components/documentos-page/table-styles";
import type { Documento } from "@/modules/documentos/types";
import { type FolderDocumentosTableProps } from "@/modules/documentos/components/folder-documentos-table/FolderDocumentosTable.types";
import { useFolderDocumentosTableActions } from "@/modules/documentos/hooks/folder-documentos-table/useFolderDocumentosTableActions";

export function FolderDocumentosTable(props: FolderDocumentosTableProps) {
  const { items, isLoading, errorMessage, onView, onBatchDownload } = props;
  const { columns } = useFolderDocumentosTableActions(props);

  return (
    <DataTable
      columns={columns}
      data={items}
      getRowId={(item) => item.alfrescoNodeId}
      isLoading={isLoading}
      skeletonRows={5}
      errorMessage={errorMessage}
      enableRowSelection
      getRowClassName={(item) => (item.hasFicha ? "" : "bg-amber-500/4")}
      initialPageSize={15}
      pageSizeOptions={[10, 15, 25, 50]}
      showColumnToggle={false}
      containerClassName={cn(
        EXPLORER_TABLE_CONTAINER_CLASS,
        // La tabla llega al borde del panel; selección y paginación, no.
        "[&_.mb-3]:mx-3 [&_.mt-4]:mt-0 [&_.mt-4]:px-3 [&_.mt-4]:py-3",
      )}
      tableClassName={EXPLORER_TABLE_CLASS}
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
    />
  );
}
