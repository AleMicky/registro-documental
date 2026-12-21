import { Download, ExternalLink, FileText, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/api";
import { useMetadatosCamposQuery } from "@/modules/catalogos";
import { fetchNodePreviewBlob } from "../services";
import {
  dedupeMetadatosCampos,
  formatMetadatoValue,
} from "../utils/metadatos.utils";

export interface PreviewDocumentTarget {
  nodeId: string;
  fileName: string;
  title?: string;
  mimeType?: string;
  shareUrl?: string;
  tipoDocumental?: string | null;
  metadatos?: Record<string, unknown>;
}

interface DocumentoPreviewDialogProps {
  target: PreviewDocumentTarget | null;
  onClose: () => void;
}

function isPreviewableMimeType(mimeType?: string): boolean {
  if (!mimeType) return true;
  const normalized = mimeType.toLowerCase();
  return (
    normalized.startsWith("image/") ||
    normalized.includes("pdf") ||
    normalized.startsWith("text/")
  );
}

export function DocumentoPreviewDialog({
  target,
  onClose,
}: DocumentoPreviewDialogProps) {
  const [state, setState] = useState<{
    nodeId: string | null;
    blobUrl: string | null;
    contentType: string;
    error: string | null;
  }>({
    nodeId: null,
    blobUrl: null,
    contentType: "",
    error: null,
  });
  const [isDownloadingOnDemand, setIsDownloadingOnDemand] = useState(false);
  const [downloadError, setDownloadError] = useState<{
    nodeId: string;
    message: string;
  } | null>(null);

  const shouldFetchPreview = Boolean(
    target && isPreviewableMimeType(target.mimeType),
  );

  useEffect(() => {
    if (!target || !shouldFetchPreview) return;
    let active = true;
    let createdUrl: string | null = null;

    fetchNodePreviewBlob(target.nodeId)
      .then(({ blob, contentType }) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setState({
          nodeId: target.nodeId,
          blobUrl: createdUrl,
          contentType,
          error: null,
        });
      })
      .catch((error) => {
        if (!active) return;
        setState({
          nodeId: target.nodeId,
          blobUrl: null,
          contentType: "",
          error: getApiErrorMessage(error),
        });
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [shouldFetchPreview, target]);

  const isCurrentTarget = Boolean(target && state.nodeId === target.nodeId);
  const isLoading = shouldFetchPreview && !isCurrentTarget;
  const blobUrl = isCurrentTarget ? state.blobUrl : null;
  const contentType =
    (isCurrentTarget && state.contentType) || target?.mimeType || "";
  const activeDownloadError =
    target && downloadError?.nodeId === target.nodeId
      ? downloadError.message
      : null;
  const error = (isCurrentTarget ? state.error : null) ?? activeDownloadError;

  const isImage = contentType.startsWith("image/");
  const isPdf = contentType.includes("pdf");
  const isText = contentType.startsWith("text/");
  const canRenderInline = isImage || isPdf || isText;

  const hasMetadatos = Boolean(
    target?.metadatos && Object.keys(target.metadatos).length > 0,
  );
  const metadatosCamposQuery = useMetadatosCamposQuery(
    {
      tipoDocumentalCodigo: target?.tipoDocumental ?? undefined,
      soloActivos: false,
      incluirGlobales: true,
    },
    hasMetadatos,
  );
  const camposByKey = new Map(
    dedupeMetadatosCampos(metadatosCamposQuery.data ?? []).map((c) => [
      c.clave,
      c,
    ]),
  );
  const metaEntries = target?.metadatos
    ? Object.entries(target.metadatos).filter(
        ([, v]) => v !== undefined && v !== null && v !== "",
      )
    : [];

  const triggerDownload = (url: string, fileName: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownload = async () => {
    if (!target) return;
    if (blobUrl) {
      triggerDownload(blobUrl, target.fileName);
      return;
    }

    setDownloadError(null);
    setIsDownloadingOnDemand(true);
    try {
      const { blob } = await fetchNodePreviewBlob(target.nodeId);
      const tempUrl = URL.createObjectURL(blob);
      triggerDownload(tempUrl, target.fileName);
      window.setTimeout(() => URL.revokeObjectURL(tempUrl), 1000);
    } catch (err) {
      setDownloadError({
        nodeId: target.nodeId,
        message: getApiErrorMessage(err),
      });
    } finally {
      setIsDownloadingOnDemand(false);
    }
  };

  return (
    <Dialog
      open={Boolean(target)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-5xl">
        <DialogHeader>
          <div className="flex flex-col gap-2 pr-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <DialogTitle className="truncate">
                {target?.title || target?.fileName}
              </DialogTitle>
              <DialogDescription className="truncate text-xs">
                {target?.fileName}
                {contentType ? ` · ${contentType}` : ""}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              {target?.shareUrl && (
                <Button asChild size="sm" variant="outline">
                  <a
                    href={target.shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="mr-1.5 size-3.5" />
                    Abrir en Share
                  </a>
                </Button>
              )}
              {blobUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    window.open(blobUrl, "_blank", "noopener,noreferrer")
                  }
                >
                  <ExternalLink className="mr-1.5 size-3.5" />
                  Abrir pestaña
                </Button>
              )}
              {(blobUrl || !shouldFetchPreview) && (
                <Button
                  type="button"
                  size="sm"
                  disabled={isDownloadingOnDemand}
                  onClick={() => void handleDownload()}
                >
                  {isDownloadingOnDemand ? (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  ) : (
                    <Download className="mr-1.5 size-3.5" />
                  )}
                  Descargar
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        {metaEntries.length > 0 && (
          <div className="flex flex-wrap gap-1.5 rounded-md border bg-muted/30 px-3 py-2">
            {metaEntries.map(([key, val]) => {
              const campo = camposByKey.get(key);
              return (
                <Badge
                  key={key}
                  variant="secondary"
                  className="text-xs font-normal"
                >
                  <span className="font-medium">
                    {campo?.etiqueta ?? key}:
                  </span>{" "}
                  {formatMetadatoValue(val, campo)}
                </Badge>
              );
            })}
          </div>
        )}

        <div className="min-h-[60vh] rounded-md border bg-muted/20">
          {isLoading ? (
            <div className="flex h-[60vh] items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              Cargando vista previa desde Alfresco...
            </div>
          ) : error ? (
            <div className="p-6">
              <ErrorAlert message={error} />
            </div>
          ) : !canRenderInline ? (
            <div className="flex h-[50vh] flex-col items-center justify-center gap-3 p-6 text-center">
              <FileText className="size-10 text-muted-foreground" />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Vista previa no disponible para este formato
                </p>
                <p className="text-xs text-muted-foreground">
                  El tipo de archivo ({contentType || "desconocido"}) no se
                  puede renderizar directamente en el navegador.
                </p>
              </div>
              <Button
                type="button"
                disabled={isDownloadingOnDemand}
                onClick={() => void handleDownload()}
              >
                {isDownloadingOnDemand ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Download className="mr-2 size-4" />
                )}
                Descargar archivo
              </Button>
            </div>
          ) : !blobUrl ? null : isImage ? (
            <div className="flex h-[68vh] items-center justify-center overflow-auto p-4">
              <img
                src={blobUrl}
                alt={target?.fileName}
                className="max-h-full max-w-full rounded object-contain"
              />
            </div>
          ) : (
            <iframe
              src={blobUrl}
              title={target?.fileName ?? "Vista previa"}
              className="h-[68vh] w-full rounded-md border-0"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
