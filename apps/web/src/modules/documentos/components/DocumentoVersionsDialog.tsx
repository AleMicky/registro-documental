import { ErrorAlert } from "@/components/common";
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
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import { useDocumentoVersionsQuery } from "../hooks/useDocumentos";
import type { Documento } from "../types/documento.types";

interface DocumentoVersionsDialogProps {
  documento: Documento | null;
  onClose: () => void;
}

export function DocumentoVersionsDialog({
  documento,
  onClose,
}: DocumentoVersionsDialogProps) {
  const versionsQuery = useDocumentoVersionsQuery(documento?.id ?? null);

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
          <div className="space-y-2 py-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : versionsQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(versionsQuery.error)} />
        ) : (versionsQuery.data?.items.length ?? 0) === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            No se encontraron versiones registradas en Alfresco.
          </p>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto py-2">
            {versionsQuery.data?.items.map((ver) => (
              <div
                key={ver.id}
                className="flex items-start justify-between rounded-lg border p-3 text-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      v{ver.id}
                    </Badge>
                    <span className="font-medium">{ver.name}</span>
                  </div>
                  {ver.versionComment && (
                    <p className="text-xs text-muted-foreground">
                      {ver.versionComment}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {ver.modifiedByUser?.displayName ?? "—"}
                    {ver.modifiedAt
                      ? ` · ${formatDateTime(ver.modifiedAt)}`
                      : ""}
                  </p>
                </div>
                {ver.content?.sizeInBytes !== undefined && (
                  <span className="text-xs text-muted-foreground">
                    {formatBytes(ver.content.sizeInBytes)}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
