import { Download, FileUp, History, RotateCcw } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorAlert, TableSkeleton } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { useDocumentoVersionsQuery } from "../hooks";
import { downloadVersionHistorica } from "../services/flujo.service";
import type { Documento } from "../types";
import { RestaurarVersionDialog } from "./RestaurarVersionDialog";

interface DocumentoVersionsDialogProps {
  documento: Documento | null;
  canModify: boolean;
  onClose: () => void;
  onUploadVersion: (documento: Documento) => void;
}

export function DocumentoVersionsDialog({
  documento,
  canModify,
  onClose,
  onUploadVersion,
}: DocumentoVersionsDialogProps) {
  const versionsQuery = useDocumentoVersionsQuery(documento?.id ?? null);
  const [restaurarId, setRestaurarId] = useState<string | null>(null);
  const [descargandoId, setDescargandoId] = useState<string | null>(null);

  const handleDownload = async (versionId: string, name: string) => {
    if (!documento) return;
    setDescargandoId(versionId);
    try {
      await downloadVersionHistorica(
        documento.id,
        versionId,
        `v${versionId}-${name}`,
      );
    } catch (error) {
      toast.error("No se pudo descargar la versión", getApiErrorMessage(error));
    } finally {
      setDescargandoId(null);
    }
  };

  return (
    <Dialog
      open={Boolean(documento)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Historial de versiones</DialogTitle>
          <DialogDescription>{documento?.titulo}</DialogDescription>
        </DialogHeader>

        {versionsQuery.isLoading ? (
          <TableSkeleton rows={2} rowClassName="h-8 w-full" />
        ) : versionsQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(versionsQuery.error)} />
        ) : (versionsQuery.data?.items.length ?? 0) === 0 ? (
          <EmptyState
            icon={<History className="size-8" />}
            title="Sin versiones registradas"
            description="No se encontraron versiones anteriores en Alfresco."
          />
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto py-2">
            {versionsQuery.data?.items.map((ver, index) => (
              <div
                key={ver.id}
                className="flex items-start justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      v{ver.id}
                    </Badge>
                    <span className="truncate font-medium" title={ver.name}>
                      {ver.name}
                    </span>
                    {index === 0 && <Badge variant="secondary">Actual</Badge>}
                  </div>
                  {ver.versionComment && (
                    <p className="text-xs break-words text-muted-foreground">
                      {ver.versionComment}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {ver.modifiedByUser?.displayName ?? "—"}
                    {ver.modifiedAt
                      ? ` · ${formatDateTime(ver.modifiedAt)}`
                      : ""}
                    {ver.content?.sizeInBytes !== undefined
                      ? ` · ${formatBytes(ver.content.sizeInBytes)}`
                      : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-stretch gap-1">
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={descargandoId !== null}
                    onClick={() => void handleDownload(ver.id, ver.name)}
                  >
                    <Download />
                    Descargar
                  </Button>
                  {canModify && index > 0 && (
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => setRestaurarId(ver.id)}
                    >
                      <RotateCcw />
                      Restaurar
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
          {canModify && documento && (
            <Button onClick={() => onUploadVersion(documento)}>
              <FileUp className="size-4" />
              Subir nueva versión
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
      {documento && restaurarId && (
        <RestaurarVersionDialog
          documento={documento}
          versionId={restaurarId}
          onClose={() => setRestaurarId(null)}
        />
      )}
    </Dialog>
  );
}
