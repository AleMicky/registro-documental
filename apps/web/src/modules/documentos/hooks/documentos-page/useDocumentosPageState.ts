import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useAuthStore, useDocumentosNavStore } from "@/store";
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
import {
  type DocumentosViewMode,
  type DocumentosLocationState,
} from "@/modules/documentos/components/documentos-page/DocumentosPage.types";

export function useDocumentosPageState() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const expedienteFilter = searchParams.get("expedienteId") ?? "ALL";
  const viewParam = searchParams.get("view");
  const viewMode: DocumentosViewMode =
    viewParam === "todos" || viewParam === "espacios"
      ? viewParam
      : expedienteFilter !== "ALL"
        ? "todos"
        : "espacios";
  const restoredFolder =
    ((location.state ?? null) as DocumentosLocationState | null)
      ?.restoreFolder ?? null;
  const username = useAuthStore((state) => state.user?.username ?? "");
  const rememberFolder = useDocumentosNavStore((state) => state.rememberFolder);
  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSpaceFolder | null>(
      () =>
        restoredFolder ??
        useDocumentosNavStore.getState().lastFolderByUser[username] ??
        null,
    );
  useEffect(() => {
    if (username && selectedFolder) rememberFolder(username, selectedFolder);
  }, [rememberFolder, selectedFolder, username]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [estadoFilter, setEstadoFilter] = useState("ALL");
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const isBatchDownloadingRef = useRef(false);
  const [moveTarget, setMoveTarget] = useState<Documento | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);
  const [versionTarget, setVersionTarget] = useState<Documento | null>(null);
  const [versionError, setVersionError] = useState<string | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Documento | null>(null);
  const [flujoTarget, setFlujoTarget] = useState<Documento | null>(null);
  const [deleting, setDeleting] = useState<Documento | null>(null);
  const isEspaciosView = viewMode === "espacios";
  const isTodosView = viewMode === "todos";
  const expedientesQuery = useExpedientesSelectorQuery(
    isTodosView || Boolean(moveTarget),
  );
  const documentosQuery = useDocumentosQuery(
    {
      page,
      limit: 15,
      search: debouncedSearch || undefined,
      estado:
        estadoFilter === "ALL" ? undefined : (estadoFilter as DocumentoEstado),
      expedienteId: expedienteFilter === "ALL" ? undefined : expedienteFilter,
    },
    isTodosView,
  );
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
    if (!folderMissing) return;
    useDocumentosNavStore.getState().forgetFolder(username);
    setSelectedFolder(null);
  }, [folderMissing, username]);
  const moveMutation = useMoveDocumentoMutation();
  const versionMutation = useUploadDocumentoVersionMutation();
  const deleteMutation = useDeleteDocumentoMutation();
  const buildReturnUrl = useCallback(() => {
    const params = new URLSearchParams();
    params.set("view", viewMode);
    if (expedienteFilter !== "ALL") {
      params.set("expedienteId", expedienteFilter);
    }
    const qs = params.toString();
    return qs ? `/documentos?${qs}` : "/documentos";
  }, [expedienteFilter, viewMode]);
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
  const handleExpedienteFilterChange = useCallback(
    (value: string) => {
      setPage(1);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === "ALL") {
            next.delete("expedienteId");
          } else {
            next.set("expedienteId", value);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );
  const handleResetFilters = useCallback(() => {
    setSearch("");
    setEstadoFilter("ALL");
    handleExpedienteFilterChange("ALL");
  }, [handleExpedienteFilterChange]);
  const handleNavigateNew = useCallback(
    (targetFolder?: SelectedSpaceFolder | null) => {
      setActionError(null);
      const query =
        !targetFolder && expedienteFilter !== "ALL"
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
    expedienteFilter,
    selectedFolder,
    setSelectedFolder,
    page,
    setPage,
    search,
    setSearch,
    estadoFilter,
    setEstadoFilter,
    actionError,
    setActionError,
    downloadingId,
    setDownloadingId,
    isBatchDownloadingRef,
    moveTarget,
    setMoveTarget,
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
    handleExpedienteFilterChange,
    handleResetFilters,
    handleNavigateNew,
    handleNavigateEdit,
    handleNavigateCatalog,
    handleDownload,
  };
}
