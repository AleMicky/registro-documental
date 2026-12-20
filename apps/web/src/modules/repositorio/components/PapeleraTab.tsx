import {
  FileText,
  Folder,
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
import {
  usePapeleraQuery,
  usePurgeDeletedNodeMutation,
  useRestoreDeletedNodeMutation,
} from "../hooks/useRepositorio";
import type { DeletedNodeItem } from "../types/repositorio.types";

export function PapeleraTab() {
  const [purgingNode, setPurgingNode] = useState<DeletedNodeItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const papeleraQuery = usePapeleraQuery(0, 100);
  const restoreMutation = useRestoreDeletedNodeMutation();
  const purgeMutation = usePurgeDeletedNodeMutation();

  const items = papeleraQuery.data?.items ?? [];

  const handleRestore = useCallback(
    (node: DeletedNodeItem) => {
      setActionError(null);
      setActionSuccess(null);
      restoreMutation.mutate(node.id, {
        onSuccess: () => {
          setActionSuccess(
            `"${node.name}" fue restaurado a su ubicación original en Alfresco.`,
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      });
    },
    [restoreMutation],
  );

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
            <div className="flex items-center gap-2">
              {node.isFolder ? (
                <Folder className="size-4 shrink-0 text-amber-500" />
              ) : (
                <FileText className="size-4 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0">
                <div className="truncate font-medium">{node.name}</div>
                <div className="truncate font-mono text-[11px] text-muted-foreground">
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
          <Badge variant="outline">
            {row.original.isFolder ? "Carpeta" : "Archivo"}
          </Badge>
        ),
      },
      {
        id: "tamano",
        accessorFn: (node) => node.content?.sizeInBytes ?? 0,
        meta: {
          label: "Tamaño",
          cellClassName: "text-sm text-muted-foreground",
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
          cellClassName: "text-sm",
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
          cellClassName: "text-sm text-muted-foreground",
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
          headerClassName: "w-28 text-right",
          cellClassName: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const node = row.original;
          const busy = restoreMutation.isPending || purgeMutation.isPending;
          return (
            <div className="flex items-center justify-end gap-1">
              <ActionIconButton
                label="Restaurar elemento"
                icon={<RotateCcw className="size-4" />}
                onClick={() => handleRestore(node)}
                disabled={busy}
              />
              <ActionIconButton
                label="Purgar permanentemente"
                icon={<Trash2 className="size-4" />}
                destructive
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setPurgingNode(node);
                }}
                disabled={busy}
              />
            </div>
          );
        },
      },
    ],
    [handleRestore, purgeMutation.isPending, restoreMutation.isPending],
  );

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      <DataTableCard
        title="Papelera del repositorio (Archive Store)"
        description={`${items.length} elemento(s) eliminados disponibles para restaurar o purgar`}
        filters={
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void papeleraQuery.refetch()}
              disabled={papeleraQuery.isFetching}
            >
              <RefreshCw className="mr-1.5 size-4" />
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
          data={items}
          getRowId={(node) => node.id}
          searchable
          searchPlaceholder="Buscar elemento en la papelera..."
          enableRowSelection
          emptyState={
            <EmptyState
              icon={<Trash2 className="size-10" />}
              title="La papelera está vacía"
              description="Los archivos, carpetas o sitios eliminados de forma no permanente aparecerán aquí para poder restaurarlos."
            />
          }
        />
      </DataTableCard>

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
              setActionSuccess(
                `"${purgingNode.name}" fue purgado permanentemente de la papelera.`,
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
    </div>
  );
}
