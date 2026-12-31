import { useCallback, useState } from "react";
import { getApiErrorMessage } from "@/lib/api";
import {
  downloadDocumento,
  downloadNodo,
  type PreviewDocumentTarget,
  type SearchDocumentItem,
} from "@/modules/documentos";

const descargar = (item: SearchDocumentItem) =>
  item.documento
    ? downloadDocumento(item.documento)
    : downloadNodo(item.alfrescoNodeId, item.nombreArchivo);

/** Vista previa y descargas de los resultados. */
export function useBusquedaAcciones() {
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  /** Nodo que se está descargando. */
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const preview = useCallback((item: SearchDocumentItem) => {
    const doc = item.documento;
    setPreviewTarget({
      nodeId: item.alfrescoNodeId,
      fileName: item.nombreArchivo,
      title: doc?.titulo ?? item.nombreArchivo,
      mimeType: item.mimeType,
      tipoDocumental: doc?.tipoDocumental,
    });
  }, []);

  /** Descarga uno a uno; si alguno falla sigue con el resto y lo informa. */
  const batchDownload = useCallback(async (items: SearchDocumentItem[]) => {
    setActionError(null);
    const fallidos: string[] = [];
    for (const item of items) {
      setDownloadingId(item.alfrescoNodeId);
      try {
        await descargar(item);
      } catch (err) {
        fallidos.push(`${item.nombreArchivo} (${getApiErrorMessage(err)})`);
      }
    }
    setDownloadingId(null);
    if (fallidos.length) {
      setActionError(
        `No se pudo descargar ${fallidos.length} de ${items.length}: ${fallidos.join("; ")}`,
      );
    }
  }, []);

  const download = useCallback(
    (item: SearchDocumentItem) => batchDownload([item]),
    [batchDownload],
  );

  return {
    previewTarget,
    closePreview: () => setPreviewTarget(null),
    preview,
    download,
    batchDownload,
    actionError,
    clearActionError: () => setActionError(null),
    downloadingId,
  };
}
