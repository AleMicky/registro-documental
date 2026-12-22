import { FileSpreadsheet, FolderTree, List, RefreshCw, Upload } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ConfirmDialog, ErrorAlert, PageContainer } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useAlfrescoFolderPermissions } from "@/modules/alfresco";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import { CarpetaSeleccionadaCard } from "../components/CarpetaSeleccionadaCard";
import {
  DocumentoPreviewDialog,
  type PreviewDocumentTarget,
} from "../components/DocumentoPreviewDialog";
import { DocumentosFilters } from "../components/DocumentosFilters";
import { DocumentoFlujoDialog } from "../components/DocumentoFlujoDialog";
import { DocumentosTable } from "../components/DocumentosTable";
import { DocumentoVersionsDialog } from "../components/DocumentoVersionsDialog";
import { FolderDocumentosTable } from "../components/FolderDocumentosTable";
import { MisEspaciosTree } from "../components/MisEspaciosTree";
import { MoveDocumentoDialog } from "../components/MoveDocumentoDialog";
import { UploadVersionDialog } from "../components/UploadVersionDialog";
import {
  useDeleteDocumentoMutation,
  useDocumentosQuery,
  useFolderDocumentosQuery,
  useMoveDocumentoMutation,
  useUploadDocumentoVersionMutation,
} from "../hooks";
import { downloadDocumento } from "../services";
import type {
  CargaMasivaLocationState,
  Documento,
  DocumentoEstado,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "../types";
import type { DocumentoFormLocationState } from "./DocumentoFormPage";

type DocumentosViewMode = "espacios" | "todos";

interface DocumentosLocationState {
  restoreFolder?: SelectedSpaceFolder | null;
}

export function DocumentosPage() {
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

  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSpaceFolder | null>(restoredFolder);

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
      shareUrl: item.shareUrl,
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
    setMoveTarget(doc);
  }, []);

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

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      {/* Compact Header & Mode Switcher */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Documentos
            </h1>
            {isTodosView && meta && (
              <Badge
                variant="secondary"
                className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
              >
                {meta.total} registro(s)
              </Badge>
            )}
            {isEspaciosView && selectedFolder && folderDocsQuery.data && (
              <Badge
                variant="secondary"
                className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
              >
                {folderDocsQuery.data.items.length} archivo(s)
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Explora tus espacios en Alfresco, verifica permisos por carpeta y
            gestiona fichas documentales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border/80 bg-muted/40 p-0.5">
            <Button
              type="button"
              size="sm"
              variant={isEspaciosView ? "secondary" : "ghost"}
              className="h-7.5 gap-1.5 rounded-md px-2.5 text-xs"
              onClick={() => handleViewModeChange("espacios")}
            >
              <FolderTree className="size-3.5" />
              Mis espacios
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isTodosView ? "secondary" : "ghost"}
              className="h-7.5 gap-1.5 rounded-md px-2.5 text-xs"
              onClick={() => handleViewModeChange("todos")}
            >
              <List className="size-3.5" />
              Todos los registros
            </Button>
          </div>

          {isTodosView && (
            <>
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="size-8 shrink-0"
                title="Actualizar listado"
                aria-label="Actualizar listado"
                disabled={documentosQuery.isFetching}
                onClick={() => void documentosQuery.refetch()}
              >
                <RefreshCw
                  className={cn(
                    "size-3.5",
                    documentosQuery.isFetching && "animate-spin",
                  )}
                />
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 px-2.5 text-xs"
                onClick={() => {
                  const state: CargaMasivaLocationState = {
                    expedienteId:
                      expedienteFilter !== "ALL" ? expedienteFilter : null,
                  };
                  navigate("/carga-masiva", { state });
                }}
              >
                <FileSpreadsheet className="size-3.5" />
                Carga masiva
              </Button>

              <Button
                type="button"
                size="sm"
                className="h-8 gap-1.5 px-3 text-xs"
                onClick={() => handleNavigateNew(null)}
              >
                <Upload className="size-3.5" />
                Subir documento
              </Button>
            </>
          )}
        </div>
      </div>

      {actionError && (
        <ErrorAlert
          message={actionError}
          onDismiss={() => setActionError(null)}
        />
      )}

      {isEspaciosView ? (
        <div className="grid items-start gap-3.5 lg:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
          <MisEspaciosTree
            selectedFolderId={selectedFolder?.folderId ?? null}
            onSelectFolder={(folder) => {
              setActionError(null);
              setSelectedFolder(folder);
            }}
          />

          <div className="min-w-0 space-y-3">
            <CarpetaSeleccionadaCard
              selectedFolder={selectedFolder}
              permissions={folderPermissionsQuery.data}
              isCheckingPermissions={folderPermissionsQuery.isFetching}
              permissionsError={
                folderPermissionsQuery.isError
                  ? getApiErrorMessage(folderPermissionsQuery.error)
                  : null
              }
              isRefreshingFolder={
                folderDocsQuery.isFetching || folderPermissionsQuery.isFetching
              }
              onRefreshFolder={() => {
                void folderDocsQuery.refetch();
                void folderPermissionsQuery.refetch();
              }}
              onUploadClick={() => {
                if (!selectedFolder) return;
                handleNavigateNew(selectedFolder);
              }}
              onSwitchToAll={() => handleViewModeChange("todos")}
            />

            {selectedFolder && (
              <FolderDocumentosTable
                key={selectedFolder.folderId}
                items={folderDocsQuery.data?.items ?? []}
                isLoading={folderDocsQuery.isLoading}
                errorMessage={
                  folderDocsQuery.isError
                    ? getApiErrorMessage(folderDocsQuery.error)
                    : null
                }
                canModify={canModifyFolder}
                readOnlyReason={folderReadOnlyReason}
                downloadingId={downloadingId}
                isDeleting={deleteMutation.isPending}
                onView={handleViewNode}
                onDownload={handleDownload}
                onBatchDownload={handleBatchDownload}
                onEditFicha={handleNavigateEdit}
                onCatalogar={handleNavigateCatalog}
                onMove={handleOpenMove}
                onUploadVersion={handleOpenVersion}
                onViewVersions={setHistoryTarget}
                onDelete={handleOpenDelete}
              />
            )}
          </div>
        </div>
      ) : (
        <Card className="gap-0 overflow-hidden border-border/80 py-0">
          <div className="flex flex-col gap-2.5 border-b border-border/70 bg-muted/20 px-3.5 py-2.5 lg:flex-row lg:items-center lg:justify-between">
            <DocumentosFilters
              search={search}
              expedienteId={expedienteFilter}
              estado={estadoFilter}
              expedientes={expedientes}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              onExpedienteChange={handleExpedienteFilterChange}
              onEstadoChange={(value) => {
                setEstadoFilter(value);
                setPage(1);
              }}
              onReset={handleResetFilters}
            />

            <div className="text-[11px] text-muted-foreground tabular-nums">
              {documentosQuery.isLoading
                ? "Cargando documentos..."
                : meta
                  ? `Mostrando ${items.length} de ${meta.total}`
                  : null}
            </div>
          </div>

          <CardContent className="p-3">
            <DocumentosTable
              items={items}
              meta={meta}
              isLoading={documentosQuery.isLoading}
              errorMessage={
                documentosQuery.isError
                  ? getApiErrorMessage(documentosQuery.error)
                  : null
              }
              onPageChange={setPage}
              downloadingId={downloadingId}
              isDeleting={deleteMutation.isPending}
              onPreview={handlePreviewDocumento}
              onEditFicha={handleNavigateEdit}
              onMove={handleOpenMove}
              onDownload={handleDownload}
              onBatchDownload={handleBatchDownload}
              onUploadVersion={handleOpenVersion}
              onViewVersions={setHistoryTarget}
              onOpenFlujo={setFlujoTarget}
              onDelete={handleOpenDelete}
            />
          </CardContent>
        </Card>
      )}

      <UploadVersionDialog
        documento={versionTarget}
        isSubmitting={versionMutation.isPending}
        errorMessage={versionError}
        onClose={() => {
          setVersionTarget(null);
          setVersionError(null);
        }}
        onSubmit={(id, payload) => {
          setVersionError(null);
          versionMutation.mutate(
            { id, payload },
            {
              onSuccess: () => {
                setVersionTarget(null);
                setVersionError(null);
                setActionError(null);
              },
              onError: (error) => setVersionError(getApiErrorMessage(error)),
            },
          );
        }}
      />

      <DocumentoVersionsDialog
        documento={historyTarget}
        onClose={() => setHistoryTarget(null)}
      />

      <DocumentoFlujoDialog
        documento={flujoTarget}
        open={Boolean(flujoTarget)}
        onOpenChange={(open) => {
          if (!open) setFlujoTarget(null);
        }}
      />

      <MoveDocumentoDialog
        documento={moveTarget}
        expedientes={expedientes}
        isSubmitting={moveMutation.isPending}
        errorMessage={moveError}
        onClose={() => {
          setMoveTarget(null);
          setMoveError(null);
        }}
        onSubmit={(id, payload) => {
          setMoveError(null);
          moveMutation.mutate(
            { id, payload },
            {
              onSuccess: () => {
                setMoveTarget(null);
                setMoveError(null);
                setActionError(null);
              },
              onError: (err) => setMoveError(getApiErrorMessage(err)),
            },
          );
        }}
      />

      <DocumentoPreviewDialog
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Eliminar documento "${deleting?.titulo ?? ""}"`}
        description="El documento será eliminado de PostgreSQL y su archivo en Alfresco se moverá a la papelera."
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(null);
              setActionError(null);
              if (isTodosView && page > 1 && items.length <= 1) {
                setPage((prev) => Math.max(1, prev - 1));
              }
            },
            onError: (error) => {
              const message = getApiErrorMessage(error);
              setDeleting(null);
              setActionError(message);
              toast.error("No se pudo eliminar el documento", message);
            },
          });
        }}
      />
    </PageContainer>
  );
}
