import { useCallback, useState } from "react";
import { getApiErrorMessage } from "@/lib/api";
import {
  type Documento,
  downloadDocumento,
  type PreviewDocumentTarget,
  type SearchDocumentItem,
} from "@/modules/documentos";

/** Vista previa y descargas de los resultados. */
export function useBusquedaAcciones() {
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const preview = useCallback((item: SearchDocumentItem) => {
    const doc = item.documento;
    setPreviewTarget({
      nodeId: item.alfrescoNodeId,
      fileName: item.nombreArchivo,
      title: doc?.titulo ?? item.nombreArchivo,
      mimeType: item.mimeType,
      shareUrl: item.shareUrl,
      tipoDocumental: doc?.tipoDocumental,
    });
  }, []);

  const batchDownload = useCallback((docs: Documento[]) => {
    setActionError(null);
    void (async () => {
      for (const doc of docs) {
        setDownloadingId(doc.id);
        try {
          await downloadDocumento(doc);
        } catch (err) {
          setActionError(getApiErrorMessage(err));
          break;
        }
      }
      setDownloadingId(null);
    })();
  }, []);

  const download = useCallback(
    (doc: Documento) => batchDownload([doc]),
    [batchDownload],
  );

  return {
    previewTarget,
    closePreview: () => setPreviewTarget(null),
    preview,
    download,
    batchDownload,
    actionError,
    downloadingId,
  };
}
