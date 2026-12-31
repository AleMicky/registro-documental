import { useCallback } from "react";
import { toast } from "@/lib/toast";
import { downloadDocumento } from "@/modules/documentos/services";
import type {
  Documento,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";
import { useDocumentosPageState } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageState";

export type DocumentosPageActions = ReturnType<typeof useDocumentosPageActions>;

export function useDocumentosPageActions(
  m0: ReturnType<typeof useDocumentosPageState>,
) {
  const {
    setActionError,
    setDownloadingId,
    isBatchDownloadingRef,
    setMoveTarget,
    setMoveDestino,
    setMoveError,
    setPreviewTarget,
    setVersionTarget,
    setVersionError,
    setDeleting,
    expedientesQuery,
    documentosQuery,
    folderPermissionsQuery,
  } = m0;
  const handleBatchDownload = useCallback((docs: Documento[]) => {
    if (docs.length === 0) return;
    if (isBatchDownloadingRef.current) {
      toast.info("Ya hay una descarga en lote en progreso.");
      return;
    }

    isBatchDownloadingRef.current = true;
    setActionError(null);

    void (async () => {
      let downloaded = 0;
      const failedNames: string[] = [];

      try {
        for (let i = 0; i < docs.length; i += 1) {
          const doc = docs[i];
          setDownloadingId(doc.id);
          try {
            await downloadDocumento(doc);
            downloaded += 1;
          } catch {
            failedNames.push(doc.titulo || doc.nombreArchivo);
          }

          if (i < docs.length - 1) {
            await new Promise((resolve) => window.setTimeout(resolve, 150));
          }
        }

        if (failedNames.length > 0) {
          const summary =
            downloaded > 0
              ? `Se descargaron ${downloaded} de ${docs.length} archivos. Fallaron: ${failedNames.join(", ")}.`
              : `No se pudieron descargar los archivos seleccionados (${failedNames.join(", ")}).`;
          setActionError(summary);
          toast.error("Descarga en lote incompleta", summary);
        }
      } finally {
        setDownloadingId(null);
        isBatchDownloadingRef.current = false;
      }
    })();
  }, []);
  const handleViewNode = useCallback((item: FolderDocumentItem) => {
    setActionError(null);
    setPreviewTarget({
      nodeId: item.alfrescoNodeId,
      fileName: item.nombreArchivo,
      title: item.documento?.titulo ?? item.nombreArchivo,
      mimeType: item.mimeType,
      tipoDocumental: item.documento?.tipoDocumental,
    });
  }, []);
  const handlePreviewDocumento = useCallback((doc: Documento) => {
    setActionError(null);
    setPreviewTarget({
      nodeId: doc.alfrescoNodeId,
      fileName: doc.nombreArchivo,
      title: doc.titulo,
      mimeType: doc.mimeType,
      tipoDocumental: doc.tipoDocumental,
    });
  }, []);
  const handleOpenMove = useCallback((doc: Documento) => {
    setActionError(null);
    setMoveError(null);
    setMoveDestino(null);
    setMoveTarget(doc);
  }, []);
  /** Documento soltado en una carpeta: se confirma en el mismo diálogo. */
  const handleDropDocumento = (folder: SelectedSpaceFolder, doc: Documento) => {
    if (folder.folderId === m0.selectedFolder?.folderId) {
      toast.info("El documento ya está en esta carpeta.");
      return;
    }
    handleOpenMove(doc);
    setMoveDestino(folder);
  };
  const handleOpenVersion = useCallback((doc: Documento) => {
    setActionError(null);
    setVersionError(null);
    setVersionTarget(doc);
  }, []);
  const handleOpenDelete = useCallback((doc: Documento) => {
    setActionError(null);
    setDeleting(doc);
  }, []);
  const items = documentosQuery.data?.data ?? [];
  const meta = documentosQuery.data?.meta;
  const expedientes = expedientesQuery.data?.data ?? [];
  const canModifyFolder =
    !folderPermissionsQuery.isFetching &&
    !folderPermissionsQuery.isError &&
    Boolean(folderPermissionsQuery.data?.canUpload);
  const folderReadOnlyReason = folderPermissionsQuery.isError
    ? "No se pudieron verificar los permisos de esta carpeta"
    : folderPermissionsQuery.data?.reason;

  return {
    handleBatchDownload,
    handleViewNode,
    handlePreviewDocumento,
    handleOpenMove,
    handleDropDocumento,
    handleOpenVersion,
    handleOpenDelete,
    items,
    meta,
    expedientes,
    canModifyFolder,
    folderReadOnlyReason,
  };
}
