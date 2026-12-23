import { FileText, Folder, RotateCcw, Trash2 } from "lucide-react";
import { useMemo } from "react";
import {
  ActionIconButton,
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { formatBytes, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DeletedNodeItem } from "@/modules/repositorio/types/papelera.types";
import { usePapeleraTabState } from "@/modules/repositorio/hooks/papelera-tab/usePapeleraTabState";

export function usePapeleraTabActions(
  m0: ReturnType<typeof usePapeleraTabState>,
) {
  const { setPurgingNode, setActionError, isBusy, handleRestore } = m0;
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
          cellClassName: "font-mono text-xs text-muted-foreground tabular-nums",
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

  return { columns };
}
