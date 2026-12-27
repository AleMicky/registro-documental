import { HardDrive, Loader2, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import {
  ConfirmDialog,
  ConfirmNombreDialog,
  DataTable,
  DataTableCard,
  EmptyState,
  ErrorAlert,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { usePapeleraTabState } from "@/modules/repositorio/hooks/papelera-tab/usePapeleraTabState";
import { usePapeleraTabActions } from "@/modules/repositorio/hooks/papelera-tab/usePapeleraTabActions";

export function PapeleraTab() {
  const m0 = usePapeleraTabState();
  const m1 = usePapeleraTabActions(m0);
  const {
    typeFilter,
    setTypeFilter,
    purgingNode,
    setPurgingNode,
    bulkPurgeTargets,
    setBulkPurgeTargets,
    isBulkBusy,
    actionError,
    setActionError,
    papeleraQuery,
    purgeMutation,
    allItems,
    folderCount,
    fileCount,
    totalRecoverableBytes,
    filteredItems,
    isBusy,
    handleBulkRestore,
    handleBulkPurgeConfirm,
  } = m0;
  const { columns } = m1;
  const purgingSite = purgingNode?.nodeType === "st:site";
  const siteName = String(
    purgingNode?.properties?.["cm:title"] ?? purgingNode?.name ?? "",
  );
  const handlePurgeConfirm = () => {
    if (!purgingNode) return;
    purgeMutation.mutate(purgingNode.id, {
      onSuccess: () => {
        toast.success(
          "Elemento purgado permanentemente",
          `"${purgingNode.name}" fue eliminado definitivamente de Alfresco.`,
        );
        setPurgingNode(null);
      },
      onError: (err) => {
        setActionError(getApiErrorMessage(err));
        setPurgingNode(null);
      },
    });
  };

  return (
    <div className="space-y-3">
      {actionError && <ErrorAlert message={actionError} />}

      <DataTableCard
        title="Papelera del repositorio (Archive Store)"
        description={`${allItems.length} elemento(s) disponibles para restaurar o purgar`}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            {totalRecoverableBytes > 0 && (
              <Badge
                variant="outline"
                className="h-8 gap-1.5 rounded-md border-border/80 bg-muted/40 px-2.5 font-mono text-xs font-medium text-muted-foreground tabular-nums"
              >
                <HardDrive className="size-3.5" />
                {formatBytes(totalRecoverableBytes)} recuperables
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => void papeleraQuery.refetch()}
              disabled={papeleraQuery.isFetching}
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  papeleraQuery.isFetching && "animate-spin",
                )}
              />
              Actualizar
            </Button>
          </div>
        }
        isLoading={papeleraQuery.isLoading}
        errorMessage={
          papeleraQuery.isError ? getApiErrorMessage(papeleraQuery.error) : null
        }
      >
        <DataTable
          columns={columns}
          data={filteredItems}
          getRowId={(node) => node.id}
          searchable
          searchPlaceholder="Buscar elemento en la papelera..."
          enableRowSelection
          toolbarLeft={
            allItems.length > 0 ? (
              <div className="flex items-center gap-1 rounded-lg bg-muted/70 p-0.5">
                {(
                  [
                    { value: "ALL", label: "Todos", count: allItems.length },
                    { value: "FOLDER", label: "Carpetas", count: folderCount },
                    { value: "FILE", label: "Archivos", count: fileCount },
                  ] as const
                ).map((tab) => {
                  const active = typeFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setTypeFilter(tab.value)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "bg-background text-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span>{tab.label}</span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : undefined
          }
          selectionActions={(selectedRows, clearSelection) => (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 gap-1.5 bg-background text-xs"
                disabled={isBusy}
                onClick={() =>
                  void handleBulkRestore(selectedRows, clearSelection)
                }
              >
                {isBulkBusy ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <RotateCcw className="size-3" />
                )}
                Restaurar ({selectedRows.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="h-7 gap-1.5 text-xs"
                disabled={isBusy}
                onClick={() => {
                  if (selectedRows.some((n) => n.nodeType === "st:site")) {
                    setActionError(
                      "Los sitios se borran de uno en uno, desde la acción de su fila.",
                    );
                    return;
                  }
                  setBulkPurgeTargets({
                    nodes: selectedRows,
                    clearSelection,
                  });
                }}
              >
                <Trash2 className="size-3" />
                Purgar ({selectedRows.length})
              </Button>
            </>
          )}
          emptyState={
            <EmptyState
              icon={<Trash2 />}
              title={
                typeFilter === "ALL"
                  ? "La papelera está vacía"
                  : typeFilter === "FOLDER"
                    ? "No hay carpetas en la papelera"
                    : "No hay archivos en la papelera"
              }
              description={
                typeFilter === "ALL"
                  ? "Los archivos, carpetas o sitios eliminados de forma no permanente aparecerán aquí para poder restaurarlos."
                  : "Cambia el filtro de tipo para ver el resto de los elementos archivados."
              }
              action={
                typeFilter !== "ALL" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTypeFilter("ALL")}
                  >
                    Ver todos los elementos
                  </Button>
                ) : undefined
              }
            />
          }
        />
      </DataTableCard>

      {/* Confirmación de purga individual */}
      <ConfirmDialog
        open={Boolean(purgingNode) && !purgingSite}
        title="Purgar permanentemente"
        description={
          purgingNode
            ? `Esta acción eliminará definitivamente "${purgingNode.name}" de Alfresco y NO podrá recuperarse. ¿Desea continuar?`
            : ""
        }
        confirmLabel="Eliminar definitivamente"
        isLoading={purgeMutation.isPending}
        onCancel={() => setPurgingNode(null)}
        onConfirm={handlePurgeConfirm}
      />

      <ConfirmNombreDialog
        open={purgingSite}
        title="Borrar sitio definitivamente"
        description="Se borrará el sitio de Alfresco junto con sus documentos, proyectos, carpetas, campos, catálogos, codificación y configuración. NO podrá recuperarse."
        nombre={siteName}
        confirmLabel="Borrar todo"
        isLoading={purgeMutation.isPending}
        onCancel={() => setPurgingNode(null)}
        onConfirm={handlePurgeConfirm}
      />

      {/* Confirmación de purga masiva */}
      <ConfirmDialog
        open={Boolean(bulkPurgeTargets)}
        title="Purgar elementos seleccionados"
        description={
          bulkPurgeTargets
            ? `Esta acción eliminará definitivamente ${bulkPurgeTargets.nodes.length} elemento(s) de Alfresco y NO podrán recuperarse. ¿Desea continuar?`
            : ""
        }
        confirmLabel="Purgar seleccionados"
        isLoading={isBulkBusy}
        onCancel={() => {
          if (!isBulkBusy) setBulkPurgeTargets(null);
        }}
        onConfirm={() => void handleBulkPurgeConfirm()}
      />
    </div>
  );
}
