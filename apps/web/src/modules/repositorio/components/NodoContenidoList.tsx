import {
  Archive,
  Copy,
  Eye,
  FileText,
  Folder,
  FolderInput,
  History,
  Loader2,
  Lock,
  LockOpen,
} from "lucide-react";
import { useState } from "react";
import {
  ActionIconButton,
  EmptyState,
  ErrorAlert,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { toast } from "@/lib/toast";
import {
  ModificadoPor,
  openAlfrescoNodeInViewer,
  textoDeNodo,
} from "@/modules/alfresco";
import { useRepoChildrenQuery } from "../hooks/useNodos";
import {
  useLockRepoNodeMutation,
  useUnlockRepoNodeMutation,
} from "../hooks/useNodosAcciones";
import {
  createRepoDownloadZip,
  downloadRepoZipFile,
  getRepoDownloadZipStatus,
} from "../services/nodos-acciones.service";
import type { RepoNodeItem } from "../types/nodos.types";
import type { RepositorioSitio } from "../types/sitios.types";
import { NodoMoverCopiarDialog } from "./NodoMoverCopiarDialog";
import { NodoVersionesDialog } from "./NodoVersionesDialog";

interface NodoContenidoListProps {
  sitio: RepositorioSitio;
  folderId: string;
  folderName: string;
}

export function NodoContenidoList({
  sitio,
  folderId,
  folderName,
}: NodoContenidoListProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [moveCopyTarget, setMoveCopyTarget] = useState<{
    mode: "move" | "copy";
    node: RepoNodeItem;
  } | null>(null);
  const [versionsNode, setVersionsNode] = useState<RepoNodeItem | null>(null);

  const childrenQuery = useRepoChildrenQuery(folderId, false, true);
  const lockMutation = useLockRepoNodeMutation();
  const unlockMutation = useUnlockRepoNodeMutation();

  const items = childrenQuery.data?.items ?? [];

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleLock = async (node: RepoNodeItem) => {
    try {
      if (node.isLocked) {
        await unlockMutation.mutateAsync(node.id);
        toast.success(`"${node.name}" desbloqueado.`);
      } else {
        await lockMutation.mutateAsync({ nodeId: node.id });
        toast.success(`"${node.name}" bloqueado.`);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleDownloadZip = async () => {
    const targets = selectedIds.length > 0 ? selectedIds : [folderId];
    setIsDownloadingZip(true);
    try {
      const created = await createRepoDownloadZip(targets);
      let status = created.status;
      for (let attempt = 0; attempt < 20 && status !== "DONE"; attempt++) {
        if (status === "CANCELLED" || status === "MAX_CONTENT_SIZE_EXCEEDED") {
          throw new Error(`Empaquetado ZIP detenido con estado: ${status}`);
        }
        await new Promise((resolve) => setTimeout(resolve, 600));
        const polled = await getRepoDownloadZipStatus(created.id);
        status = polled.status;
      }
      if (status !== "DONE") {
        throw new Error("El empaquetado ZIP tardó demasiado. Intenta nuevamente.");
      }
      await downloadRepoZipFile(created.id);
      toast.success("Archivo ZIP descargado correctamente.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsDownloadingZip(false);
    }
  };

  return (
    <>
      <Card className="gap-0 border-border/80 py-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
          <div>
            <CardTitle className="text-sm font-semibold">
              Contenido de {folderName}
            </CardTitle>
            <CardDescription className="text-xs">
              Explora archivos y subcarpetas, bloquea nodos, gestiona versiones o descarga en ZIP.
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleDownloadZip}
            disabled={isDownloadingZip}
          >
            {isDownloadingZip ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Archive className="size-3.5" />
            )}
            {selectedIds.length > 0
              ? `Descargar ZIP (${selectedIds.length})`
              : "Descargar carpeta ZIP"}
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {childrenQuery.isLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ) : childrenQuery.isError ? (
            <div className="p-4">
              <ErrorAlert message={getApiErrorMessage(childrenQuery.error)} />
            </div>
          ) : items.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Folder />}
                title="Carpeta vacía"
                description="Esta carpeta aún no contiene documentos ni subcarpetas en Alfresco."
              />
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {items.map((node) => (
                <div
                  key={node.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs hover:bg-muted/30"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Checkbox
                      checked={selectedIds.includes(node.id)}
                      onCheckedChange={() => toggleSelect(node.id)}
                      aria-label={`Seleccionar ${node.name}`}
                    />
                    {node.isFolder ? (
                      <Folder className="size-4 shrink-0 text-amber-500" />
                    ) : (
                      <FileText className="size-4 shrink-0 text-primary" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-foreground">
                          {node.name}
                        </span>
                        {node.isLocked && (
                          <Badge
                            variant="outline"
                            className="h-4 border-amber-500/40 bg-amber-500/10 px-1.5 text-[11px] text-amber-700 dark:text-amber-400"
                          >
                            Bloqueado
                          </Badge>
                        )}
                      </div>
                      {node.isFolder && textoDeNodo(node, "cm:description") && (
                        <p className="break-words text-foreground/80">
                          {textoDeNodo(node, "cm:description")}
                        </p>
                      )}
                      {node.isFile && node.content && (
                        <p className="text-xs text-muted-foreground">
                          {formatBytes(node.content.sizeInBytes)}
                        </p>
                      )}
                      <ModificadoPor
                        fecha={node.modifiedAt}
                        usuario={node.modifiedByUser?.displayName}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {node.isFile && (
                      <>
                        <ActionIconButton
                          label="Previsualizar"
                          icon={<Eye className="size-3.5" />}
                          onClick={() =>
                            void openAlfrescoNodeInViewer(node.id).catch((e) =>
                              toast.error(getApiErrorMessage(e)),
                            )
                          }
                        />
                        <ActionIconButton
                          label="Versiones y rendiciones"
                          icon={<History className="size-3.5" />}
                          onClick={() => setVersionsNode(node)}
                        />
                        <ActionIconButton
                          label={node.isLocked ? "Desbloquear" : "Bloquear"}
                          icon={
                            node.isLocked ? (
                              <LockOpen className="size-3.5" />
                            ) : (
                              <Lock className="size-3.5" />
                            )
                          }
                          onClick={() => void handleToggleLock(node)}
                        />
                      </>
                    )}
                    <ActionIconButton
                      label="Mover"
                      icon={<FolderInput className="size-3.5" />}
                      onClick={() => setMoveCopyTarget({ mode: "move", node })}
                    />
                    <ActionIconButton
                      label="Copiar"
                      icon={<Copy className="size-3.5" />}
                      onClick={() => setMoveCopyTarget({ mode: "copy", node })}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {moveCopyTarget && (
        <NodoMoverCopiarDialog
          mode={moveCopyTarget.mode}
          node={moveCopyTarget.node}
          sitio={sitio}
          carpetaActualId={folderId}
          onClose={() => setMoveCopyTarget(null)}
        />
      )}

      <NodoVersionesDialog
        open={Boolean(versionsNode)}
        node={versionsNode}
        onOpenChange={(open) => {
          if (!open) setVersionsNode(null);
        }}
      />
    </>
  );
}
