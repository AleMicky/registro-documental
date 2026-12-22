import {
  Download,
  Eye,
  FileStack,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { ConfirmDialog, ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import {
  useCreateRenditionMutation,
  useDeleteVersionMutation,
  useRepoNodeRenditionsQuery,
  useRepoNodeVersionsQuery,
  useRevertVersionMutation,
} from "../hooks/useNodosAcciones";
import {
  downloadRepoVersionFile,
  openRepoNodeRendition,
} from "../services/nodos-acciones.service";
import type { RepoNodeItem } from "../types/nodos.types";

interface NodoVersionesDialogProps {
  open: boolean;
  node: RepoNodeItem | null;
  onOpenChange: (open: boolean) => void;
}

export function NodoVersionesDialog({
  open,
  node,
  onOpenChange,
}: NodoVersionesDialogProps) {
  const [confirmDeleteVersionId, setConfirmDeleteVersionId] = useState<
    string | null
  >(null);

  const versionsQuery = useRepoNodeVersionsQuery(open ? node?.id ?? null : null);
  const renditionsQuery = useRepoNodeRenditionsQuery(
    open ? node?.id ?? null : null,
  );
  const revertMutation = useRevertVersionMutation();
  const deleteVersionMutation = useDeleteVersionMutation();
  const createRenditionMutation = useCreateRenditionMutation();

  const handleRevert = async (versionId: string) => {
    if (!node) return;
    try {
      await revertMutation.mutateAsync({
        nodeId: node.id,
        versionId,
        majorVersion: true,
        comment: `Revertido desde versión ${versionId}`,
      });
      toast.success(`Documento revertido a la versión ${versionId}.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleDeleteVersion = async () => {
    if (!node || !confirmDeleteVersionId) return;
    try {
      await deleteVersionMutation.mutateAsync({
        nodeId: node.id,
        versionId: confirmDeleteVersionId,
      });
      toast.success(`Versión ${confirmDeleteVersionId} eliminada.`);
      setConfirmDeleteVersionId(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleDownloadVersion = async (versionId: string, name: string) => {
    if (!node) return;
    try {
      await downloadRepoVersionFile(node.id, versionId, `v${versionId}-${name}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleCreateRendition = async (renditionId: string) => {
    if (!node) return;
    try {
      await createRenditionMutation.mutateAsync({
        nodeId: node.id,
        renditionId,
      });
      toast.success(`Generación de rendición "${renditionId}" solicitada.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleOpenRendition = async (renditionId: string) => {
    if (!node) return;
    try {
      await openRepoNodeRendition(node.id, renditionId);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <History className="size-4 text-primary" />
              Versiones y Rendiciones
            </DialogTitle>
            <DialogDescription className="truncate text-xs">
              {node?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <FileStack className="size-3.5 text-muted-foreground" />
                Historial de versiones
              </h4>
              {versionsQuery.isLoading ? (
                <Skeleton className="h-24 w-full rounded-lg" />
              ) : versionsQuery.isError ? (
                <ErrorAlert message={getApiErrorMessage(versionsQuery.error)} />
              ) : !versionsQuery.data?.items.length ? (
                <p className="text-xs text-muted-foreground">
                  Este documento aún no tiene versiones registradas.
                </p>
              ) : (
                <div className="divide-y divide-border/70 rounded-lg border border-border/80">
                  {versionsQuery.data.items.map((ver, index) => (
                    <div
                      key={ver.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={index === 0 ? "default" : "secondary"}
                            className="h-5 font-mono text-[10px]"
                          >
                            v{ver.id}
                          </Badge>
                          <span className="truncate font-medium">
                            {ver.name}
                          </span>
                          {ver.content?.sizeInBytes !== undefined && (
                            <span className="text-[11px] text-muted-foreground">
                              {formatBytes(ver.content.sizeInBytes)}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {ver.modifiedByUser?.displayName ?? "Sistema"} ·{" "}
                          {ver.modifiedAt ? formatDateTime(ver.modifiedAt) : "—"}
                          {ver.versionComment ? ` · "${ver.versionComment}"` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => handleDownloadVersion(ver.id, ver.name)}
                        >
                          <Download className="size-3" />
                          Descargar
                        </Button>
                        {index > 0 && (
                          <>
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={revertMutation.isPending}
                              onClick={() => handleRevert(ver.id)}
                            >
                              <RotateCcw className="size-3" />
                              Revertir
                            </Button>
                            <Button
                              size="xs"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setConfirmDeleteVersionId(ver.id)}
                            >
                              <Trash2 className="size-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Sparkles className="size-3.5 text-muted-foreground" />
                Rendiciones (Transformaciones Alfresco)
              </h4>
              {renditionsQuery.isLoading ? (
                <Skeleton className="h-16 w-full rounded-lg" />
              ) : renditionsQuery.isError ? (
                <ErrorAlert
                  message={getApiErrorMessage(renditionsQuery.error)}
                />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(renditionsQuery.data ?? []).map((rend) => {
                    const isReady = rend.status === "CREATED";
                    return (
                      <div
                        key={rend.id}
                        className="flex items-center gap-1.5 rounded-lg border border-border/80 bg-muted/20 px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-mono text-[11px] font-medium">
                          {rend.id}
                        </span>
                        <Badge
                          variant="outline"
                          className="h-4 px-1.5 text-[10px]"
                        >
                          {isReady ? "Lista" : "Pendiente"}
                        </Badge>
                        {isReady ? (
                          <Button
                            size="xs"
                            variant="ghost"
                            className="h-6 px-1.5"
                            onClick={() => handleOpenRendition(rend.id)}
                          >
                            <Eye className="size-3" />
                          </Button>
                        ) : (
                          <Button
                            size="xs"
                            variant="ghost"
                            className="h-6 px-1.5"
                            disabled={createRenditionMutation.isPending}
                            onClick={() => handleCreateRendition(rend.id)}
                          >
                            {createRenditionMutation.isPending ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              "Generar"
                            )}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmDeleteVersionId)}
        onCancel={() => setConfirmDeleteVersionId(null)}
        title="Eliminar versión del historial"
        description={`¿Eliminar permanentemente la versión ${confirmDeleteVersionId ?? ""}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar versión"
        variant="destructive"
        isLoading={deleteVersionMutation.isPending}
        onConfirm={handleDeleteVersion}
      />
    </>
  );
}
