import {
  FileText,
  Folder,
  HardDrive,
  Loader2,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableCard,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  usePapeleraQuery,
  usePurgeDeletedNodeMutation,
  useRestoreDeletedNodeMutation,
} from "../hooks/useRepositorio";
import type { DeletedNodeItem } from "../types/repositorio.types";

type TrashTypeFilter = "ALL" | "FOLDER" | "FILE";

export function PapeleraTab() {
  const [typeFilter, setTypeFilter] = useState<TrashTypeFilter>("ALL");
  const [purgingNode, setPurgingNode] = useState<DeletedNodeItem | null>(null);
  const [bulkPurgeTargets, setBulkPurgeTargets] = useState<{
    nodes: DeletedNodeItem[];
    clearSelection: () => void;
  } | null>(null);
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const papeleraQuery = usePapeleraQuery(0, 100);
  const restoreMutation = useRestoreDeletedNodeMutation();
  const purgeMutation = usePurgeDeletedNodeMutation();

  const allItems = useMemo(
    () => papeleraQuery.data?.items ?? [],
    [papeleraQuery.data?.items],
  );

  const folderCount = useMemo(
    () => allItems.filter((item) => item.isFolder).length,
    [allItems],
  );
  const fileCount = allItems.length - folderCount;

  const totalRecoverableBytes = useMemo(
    () =>
      allItems.reduce(
        (acc, item) => acc + (item.content?.sizeInBytes ?? 0),
        0,
      ),
    [allItems],
  );

  const filteredItems = useMemo(() => {
    if (typeFilter === "FOLDER") return allItems.filter((i) => i.isFolder);
    if (typeFilter === "FILE") return allItems.filter((i) => !i.isFolder);
    return allItems;
  }, [allItems, typeFilter]);

  const isBusy =
    isBulkBusy || restoreMutation.isPending || purgeMutation.isPending;

  const handleRestore = useCallback(
    (node: DeletedNodeItem) => {
      setActionError(null);
      restoreMutation.mutate(node.id, {
        onSuccess: () => {
          toast.success(
            "Elemento restaurado",
            `"${node.name}" volvió a su ubicación original en Alfresco.`,
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      });
    },
    [restoreMutation],
  );

  const handleBulkRestore = useCallback(
    async (nodes: DeletedNodeItem[], clearSelection: () => void) => {
      if (nodes.length === 0) return;
      setActionError(null);
      setIsBulkBusy(true);
      try {
        const results = await Promise.allSettled(
          nodes.map((node) => restoreMutation.mutateAsync(node.id)),
        );
        const okCount = results.filter((r) => r.status === "fulfilled").length;
        const failCount = results.length - okCount;
        clearSelection();
        if (failCount === 0) {
          toast.success(
            `${okCount} elemento(s) restaurado(s)`,
            "Los elementos volvieron a su ubicación original en Alfresco.",
          );
        } else {
          toast.warning(
            `Restauración parcial (${okCount}/${results.length})`,
            `${failCount} elemento(s) no pudieron restaurarse.`,
          );
        }
      } finally {
        setIsBulkBusy(false);
      }
    },
    [restoreMutation],
  );

  const handleBulkPurgeConfirm = async () => {
    if (!bulkPurgeTargets) return;
    const { nodes, clearSelection } = bulkPurgeTargets;
    setActionError(null);
    setIsBulkBusy(true);
    try {
      const results = await Promise.allSettled(
        nodes.map((node) => purgeMutation.mutateAsync(node.id)),
      );
      const okCount = results.filter((r) => r.status === "fulfilled").length;
      const failCount = results.length - okCount;
      clearSelection();
      setBulkPurgeTargets(null);
      if (failCount === 0) {
        toast.success(
          `${okCount} elemento(s) purgado(s) definitivamente`,
          "El espacio ocupado ha sido liberado.",
        );
      } else {
        toast.warning(
          `Purga parcial (${okCount}/${results.length})`,
          `${failCount} elemento(s) no pudieron purgarse.`,
        );
      }
    } finally {
      setIsBulkBusy(false);
    }
  };

  const columns = useMemo<DataTableColumnDef<DeletedNodeItem>[]>(
    () => [
      {
        accessorKey: "name",
        meta: { label: "Elemento" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Elemento" />
        ),
        cell: ({ row }) => {
          const node = row.original;
          return (
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg",
                  node.isFolder
                    ? "bg-amber-500/12 text-amber-600 dark:text-amber-400"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {node.isFolder ? (
                  <Folder className="size-4" />
                ) : (
                  <FileText className="size-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-foreground">
                  {node.name}
                </div>
                <div className="truncate font-mono text-[10px] text-muted-foreground">
                  {node.path?.name ?? node.id}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        id: "tipo",
        accessorFn: (node) => (node.isFolder ? "Carpeta" : "Archivo"),
        meta: { label: "Tipo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo" />
        ),
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={cn(
              "h-5 px-2 text-[11px] font-medium",
              row.original.isFolder
                ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                : "text-muted-foreground",
            )}
          >
            {row.original.isFolder ? "Carpeta" : "Archivo"}
          </Badge>
        ),
      },
      {
        id: "tamano",
        accessorFn: (node) => node.content?.sizeInBytes ?? 0,
        meta: {
          label: "Tamaño",
          cellClassName:
            "font-mono text-xs text-muted-foreground tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tamaño" />
        ),
        cell: ({ row }) =>
          row.original.content?.sizeInBytes
            ? formatBytes(row.original.content.sizeInBytes)
            : "—",
      },
      {
        id: "archivedBy",
        accessorFn: (node) =>
          node.archivedByUser?.displayName ?? node.archivedByUser?.id ?? "",
        meta: {
          label: "Eliminado por",
          cellClassName: "text-xs text-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Eliminado por" />
        ),
        cell: ({ row }) =>
          row.original.archivedByUser?.displayName ??
          row.original.archivedByUser?.id ??
          "—",
      },
      {
        accessorKey: "archivedAt",
        meta: {
          label: "Fecha eliminación",
          cellClassName: "text-xs text-muted-foreground tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Fecha eliminación" />
        ),
        cell: ({ row }) =>
          row.original.archivedAt
            ? formatDateTime(row.original.archivedAt)
            : "—",
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          headerClassName: "w-24 text-right",
          cellClassName: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const node = row.original;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label="Restaurar elemento"
                icon={<RotateCcw className="size-3.5" />}
                onClick={() => handleRestore(node)}
                disabled={isBusy}
              />
              <ActionIconButton
                label="Purgar permanentemente"
                icon={<Trash2 className="size-3.5" />}
                destructive
                onClick={() => {
                  setActionError(null);
                  setPurgingNode(node);
                }}
                disabled={isBusy}
              />
            </div>
          );
        },
      },
    ],
    [handleRestore, isBusy],
  );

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
                      <span className="text-[10px] text-muted-foreground tabular-nums">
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
                onClick={() =>
                  setBulkPurgeTargets({
                    nodes: selectedRows,
                    clearSelection,
                  })
                }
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
        open={Boolean(purgingNode)}
        title="Purgar permanentemente"
        description={
          purgingNode
            ? `Esta acción eliminará definitivamente "${purgingNode.name}" de Alfresco y NO podrá recuperarse. ¿Desea continuar?`
            : ""
        }
        confirmLabel="Eliminar definitivamente"
        isLoading={purgeMutation.isPending}
        onCancel={() => setPurgingNode(null)}
        onConfirm={() => {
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
        }}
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
