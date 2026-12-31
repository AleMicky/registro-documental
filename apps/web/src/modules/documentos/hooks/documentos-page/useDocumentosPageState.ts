import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useDocumentosNavStore } from "@/store";
import { useAlfrescoFolderPermissions } from "@/modules/alfresco";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import { type PreviewDocumentTarget } from "@/modules/documentos/components/DocumentoPreviewDialog";
import {
  useDeleteDocumentoMutation,
  useDocumentosQuery,
  useFolderDocumentosQuery,
  useMoveDocumentoMutation,
  useUploadDocumentoVersionMutation,
} from "@/modules/documentos/hooks";
import { downloadDocumento } from "@/modules/documentos/services";
import type {
  Documento,
  DocumentoEstado,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";
import type { DocumentoFormLocationState } from "@/modules/documentos/pages/DocumentoFormPage";
import { type DocumentosViewMode } from "@/modules/documentos/components/documentos-page/DocumentosPage.types";
import { useCarpetaEnUrl } from "@/modules/documentos/hooks/documentos-page/useCarpetaEnUrl";
import { useDocumentosFiltros } from "@/modules/documentos/hooks/documentos-page/useDocumentosFiltros";
import {
  FILTRO_TODOS,
  leerOrden,
} from "@/modules/documentos/utils/documentos-filtros.utils";
import { FOLDER_PARAM } from "@/modules/documentos/utils/folder-navigation.utils";

const valorFiltro = (valor: string) =>
  valor === FILTRO_TODOS ? undefined : valor;

export type DocumentosPageState = ReturnType<typeof useDocumentosPageState>;

export function useDocumentosPageState() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const expedienteFilter = searchParams.get("expedienteId") || FILTRO_TODOS;
  const viewParam = searchParams.get("view");
  const viewMode: DocumentosViewMode =
    viewParam === "todos" || viewParam === "espacios"
      ? viewParam
      : expedienteFilter !== FILTRO_TODOS
        ? "todos"
        : "espacios";
  const isEspaciosView = viewMode === "espacios";
  const isTodosView = viewMode === "todos";
  const {
    folderId,
    selectedFolder,
    openFolder,
    setFolderId,
    username,
    isOpeningLink,
    linkError,
  } = useCarpetaEnUrl(isEspaciosView);
  const filtrosState = useDocumentosFiltros(isTodosView);
  const { filtros, setPage } = filtrosState;
  const { page } = filtros;
  const orden = leerOrden(filtros.orden);
  const pageSize = useDocumentosNavStore((state) => state.pageSize);
  const setPageSize = useDocumentosNavStore((state) => state.setPageSize);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const isBatchDownloadingRef = useRef(false);
  const [moveTarget, setMoveTarget] = useState<Documento | null>(null);
  const [moveDestino, setMoveDestino] = useState<SelectedSpaceFolder | null>(
    null,
  );
  const [moveError, setMoveError] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);
  const [versionTarget, setVersionTarget] = useState<Documento | null>(null);
  const [versionError, setVersionError] = useState<string | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Documento | null>(null);
  const [flujoTarget, setFlujoTarget] = useState<Documento | null>(null);
  const [deleting, setDeleting] = useState<Documento | null>(null);
  const expedientesQuery = useExpedientesSelectorQuery(
    isTodosView || Boolean(moveTarget),
  );
  const documentosQuery = useDocumentosQuery(
    {
      page,
      limit: pageSize,
      search: filtros.search || undefined,
      estado: valorFiltro(filtros.estado) as DocumentoEstado | undefined,
      tipoDocumental: valorFiltro(filtros.tipoDocumental),
      expedienteId: valorFiltro(filtros.expedienteId),
      ordenarPor: orden?.id,
      direccion: orden ? (orden.desc ? "desc" : "asc") : undefined,
    },
    isTodosView,
  );
  // La página puede dejar de existir (enlace viejo, último registro eliminado).
  const lastPage = documentosQuery.isPlaceholderData
    ? undefined
    : documentosQuery.data?.meta.totalPages;
  useEffect(() => {
    if (isTodosView && lastPage !== undefined && page > Math.max(1, lastPage)) {
      setPage(Math.max(1, lastPage));
    }
  }, [isTodosView, lastPage, page, setPage]);
  const folderPermissionsQuery = useAlfrescoFolderPermissions(
    selectedFolder?.folderId ?? null,
    selectedFolder?.siteId ?? null,
    isEspaciosView,
  );
  const folderDocsQuery = useFolderDocumentosQuery(
    selectedFolder?.folderId ?? null,
    selectedFolder?.siteId ?? null,
    isEspaciosView,
  );
  // La carpeta recordada puede haberse eliminado: se olvida y se vuelve al inicio.
  const folderMissing = [
    folderPermissionsQuery.error,
    folderDocsQuery.error,
  ].some((error) => isAxiosError(error) && error.response?.status === 404);
  useEffect(() => {
    if (folderMissing) {
      // Primero sale de la URL; así no vuelve a recordarse desde ella.
      if (folderId) setFolderId(null, { replace: true });
      else useDocumentosNavStore.getState().forgetFolder(username);
    } else if (isEspaciosView && !folderId && selectedFolder) {
      // Carpeta recordada: se refleja en la URL para poder compartirla.
      setFolderId(selectedFolder.folderId, {
        replace: true,
        state: { restoreFolder: selectedFolder },
      });
    }
  }, [
    folderId,
    folderMissing,
    isEspaciosView,
    selectedFolder,
    setFolderId,
    username,
  ]);
  const moveMutation = useMoveDocumentoMutation();
  const versionMutation = useUploadDocumentoVersionMutation();
  const deleteMutation = useDeleteDocumentoMutation();
  const buildReturnUrl = useCallback(() => {
    // Conserva filtros y página para volver al mismo listado.
    const params = new URLSearchParams(searchParams);
    params.set("view", viewMode);
    if (selectedFolder) params.set(FOLDER_PARAM, selectedFolder.folderId);
    return `/documentos?${params.toString()}`;
  }, [searchParams, selectedFolder, viewMode]);
  const handleViewModeChange = useCallback(
    (nextMode: DocumentosViewMode) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("view", nextMode);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );
  const handlePageSizeChange = useCallback(
    (size: number) => {
      setPageSize(size);
      setPage(1);
    },
    [setPage, setPageSize],
  );
  const handleNavigateNew = useCallback(
    (targetFolder?: SelectedSpaceFolder | null) => {
      setActionError(null);
      const query =
        !targetFolder && expedienteFilter !== FILTRO_TODOS
          ? `?expedienteId=${encodeURIComponent(expedienteFilter)}`
          : "";
      const state: DocumentoFormLocationState = {
        targetFolder: targetFolder ?? null,
        returnTo: buildReturnUrl(),
        returnFolder: selectedFolder,
      };
      navigate(`/documentos/nuevo${query}`, { state });
    },
    [buildReturnUrl, expedienteFilter, navigate, selectedFolder],
  );
  const handleNavigateEdit = useCallback(
    (doc: Documento) => {
      setActionError(null);
      const state: DocumentoFormLocationState = {
        documento: doc,
        returnTo: buildReturnUrl(),
        returnFolder: selectedFolder,
      };
      navigate(`/documentos/${doc.id}/editar`, { state });
    },
    [buildReturnUrl, navigate, selectedFolder],
  );
  const handleNavigateCatalog = useCallback(
    (item: FolderDocumentItem) => {
      setActionError(null);
      const state: DocumentoFormLocationState = {
        catalogItem: item,
        targetFolder: selectedFolder,
        returnTo: buildReturnUrl(),
        returnFolder: selectedFolder,
      };
      navigate(
        `/documentos/catalogar/${encodeURIComponent(item.alfrescoNodeId)}`,
        {
          state,
        },
      );
    },
    [buildReturnUrl, navigate, selectedFolder],
  );
  const handleDownload = useCallback((doc: Documento) => {
    setActionError(null);
    setDownloadingId(doc.id);
    void (async () => {
      try {
        await downloadDocumento(doc);
      } catch (error) {
        const message = getApiErrorMessage(error);
        setActionError(message);
        toast.error("Error al descargar", message);
      } finally {
        setDownloadingId(null);
      }
    })();
  }, []);

  return {
    navigate,
    ...filtrosState,
    selectedFolder,
    openFolder,
    isOpeningLink,
    linkError,
    actionError,
    setActionError,
    downloadingId,
    setDownloadingId,
    isBatchDownloadingRef,
    moveTarget,
    setMoveTarget,
    moveDestino,
    setMoveDestino,
    moveError,
    setMoveError,
    previewTarget,
    setPreviewTarget,
    versionTarget,
    setVersionTarget,
    versionError,
    setVersionError,
    historyTarget,
    setHistoryTarget,
    flujoTarget,
    setFlujoTarget,
    deleting,
    setDeleting,
    isEspaciosView,
    isTodosView,
    expedientesQuery,
    documentosQuery,
    folderPermissionsQuery,
    folderDocsQuery,
    moveMutation,
    versionMutation,
    deleteMutation,
    handleViewModeChange,
    handlePageSizeChange,
    handleNavigateNew,
    handleNavigateEdit,
    handleNavigateCatalog,
    handleDownload,
  };
}
