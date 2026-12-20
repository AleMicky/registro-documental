import {
  FileText,
  Folder,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTableCard,
  EmptyState,
  ErrorAlert,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

  const handleRestore = (node: DeletedNodeItem) => {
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
  };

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
        {items.length === 0 ? (
          <EmptyState
            icon={<Trash2 className="size-10" />}
            title="La papelera está vacía"
            description="Los archivos, carpetas o sitios eliminados de forma no permanente aparecerán aquí para poder restaurarlos."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Elemento</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Tamaño</TableHead>
                <TableHead>Eliminado por</TableHead>
                <TableHead>Fecha eliminación</TableHead>
                <TableHead className="w-28 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((node) => (
                <TableRow key={node.id}>
                  <TableCell>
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
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {node.isFolder ? "Carpeta" : "Archivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {node.content?.sizeInBytes
                      ? formatBytes(node.content.sizeInBytes)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {node.archivedByUser?.displayName ??
                      node.archivedByUser?.id ??
                      "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {node.archivedAt ? formatDateTime(node.archivedAt) : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <ActionIconButton
                        label="Restaurar elemento"
                        icon={<RotateCcw className="size-4" />}
                        onClick={() => handleRestore(node)}
                        disabled={
                          restoreMutation.isPending || purgeMutation.isPending
                        }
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
                        disabled={
                          restoreMutation.isPending || purgeMutation.isPending
                        }
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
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
