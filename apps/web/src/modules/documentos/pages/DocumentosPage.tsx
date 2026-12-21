import { FolderTree, List, RefreshCw, Upload } from "lucide-react";
import { useCallback, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ConfirmDialog, ErrorAlert, PageContainer } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAlfrescoFolderPermissions } from "@/modules/alfresco";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import { CarpetaSeleccionadaCard } from "../components/CarpetaSeleccionadaCard";
import {
  DocumentoPreviewDialog,
  type PreviewDocumentTarget,
} from "../components/DocumentoPreviewDialog";
import { DocumentosFilters } from "../components/DocumentosFilters";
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
} from "../hooks/useDocumentos";
import { downloadDocumento } from "../services/documentos.service";
import type {
  Documento,
  DocumentoEstado,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "../types/documento.types";
import type { DocumentoFormLocationState } from "./DocumentoFormPage";

type DocumentosViewMode = "espacios" | "todos";

interface DocumentosLocationState {
  restoreFolder?: SelectedSpaceFolder | null;
}

export function DocumentosPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialExpedienteId = searchParams.get("expedienteId") ?? "ALL";
  const initialViewParam = searchParams.get("view");
  const initialView: DocumentosViewMode =
    initialViewParam === "todos" || initialViewParam === "espacios"
      ? initialViewParam
      : initialExpedienteId !== "ALL"
        ? "todos"
        : "espacios";

  const restoredFolder =
    ((location.state ?? null) as DocumentosLocationState | null)
      ?.restoreFolder ?? null;

  const [viewMode, setViewMode] = useState<DocumentosViewMode>(initialView);
  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSpaceFolder | null>(restoredFolder);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState("ALL");
  const [expedienteFilter, setExpedienteFilter] = useState(initialExpedienteId);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [moveTarget, setMoveTarget] = useState<Documento | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);
  const [versionTarget, setVersionTarget] = useState<Documento | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Documento | null>(null);
  const [deleting, setDeleting] = useState<Documento | null>(null);

  const expedientesQuery = useExpedientesSelectorQuery();
  const documentosQuery = useDocumentosQuery({
    page,
    limit: 15,
    search: search.trim() || undefined,
    estado:
      estadoFilter === "ALL" ? undefined : (estadoFilter as DocumentoEstado),
    expedienteId: expedienteFilter === "ALL" ? undefined : expedienteFilter,
  });

  const folderPermissionsQuery = useAlfrescoFolderPermissions(
    selectedFolder?.folderId ?? null,
    selectedFolder?.siteId ?? null,
  );

  const folderDocsQuery = useFolderDocumentosQuery(
    selectedFolder?.folderId ?? null,
    selectedFolder?.siteId ?? null,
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

  const handleViewModeChange = (nextMode: DocumentosViewMode) => {
    setViewMode(nextMode);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("view", nextMode);
        return next;
      },
      { replace: true },
    );
  };

  const handleExpedienteFilterChange = (value: string) => {
    setExpedienteFilter(value);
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
  };

  const handleResetFilters = () => {
    setSearch("");
    setEstadoFilter("ALL");
    handleExpedienteFilterChange("ALL");
  };

  const handleNavigateNew = (targetFolder?: SelectedSpaceFolder | null) => {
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
  };

  const handleNavigateEdit = (doc: Documento) => {
    setActionError(null);
    const state: DocumentoFormLocationState = {
      documento: doc,
      returnTo: buildReturnUrl(),
      returnFolder: selectedFolder,
    };
    navigate(`/documentos/${doc.id}/editar`, { state });
  };

  const handleNavigateCatalog = (item: FolderDocumentItem) => {
    setActionError(null);
    const state: DocumentoFormLocationState = {
      catalogItem: item,
      targetFolder: selectedFolder,
      returnTo: buildReturnUrl(),
      returnFolder: selectedFolder,
    };
    navigate(`/documentos/catalogar/${encodeURIComponent(item.alfrescoNodeId)}`, {
      state,
    });
  };

  const handleDownload = async (doc: Documento) => {
    setActionError(null);
    setDownloadingId(doc.id);
    try {
      await downloadDocumento(doc);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleBatchDownload = (docs: Documento[]) => {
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
  };

  const handleViewNode = (item: FolderDocumentItem) => {
    setActionError(null);
    setPreviewTarget({
      nodeId: item.alfrescoNodeId,
      fileName: item.nombreArchivo,
      title: item.documento?.titulo ?? item.nombreArchivo,
      mimeType: item.mimeType,
      shareUrl: item.shareUrl,
      tipoDocumental: item.documento?.tipoDocumental,
      metadatos: item.documento?.metadatos,
    });
  };

  const handlePreviewDocumento = (doc: Documento) => {
    setActionError(null);
    setPreviewTarget({
      nodeId: doc.alfrescoNodeId,
      fileName: doc.nombreArchivo,
      title: doc.titulo,
      mimeType: doc.mimeType,
      tipoDocumental: doc.tipoDocumental,
      metadatos: doc.metadatos,
    });
  };

  const items = documentosQuery.data?.data ?? [];
  const meta = documentosQuery.data?.meta;
  const expedientes = expedientesQuery.data?.data ?? [];

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      {/* Compact Header & Mode Switcher */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Documentos
            </h1>
            {viewMode === "todos" && meta && (
              <Badge
                variant="secondary"
                className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
              >
                {meta.total} registro(s)
              </Badge>
            )}
            {viewMode === "espacios" && selectedFolder && folderDocsQuery.data && (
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
            gestiona fichas con metadatos dinámicos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border/80 bg-muted/40 p-0.5">
            <Button
              type="button"
              size="sm"
              variant={viewMode === "espacios" ? "secondary" : "ghost"}
              className="h-7.5 gap-1.5 rounded-md px-2.5 text-xs"
              onClick={() => handleViewModeChange("espacios")}
            >
              <FolderTree className="size-3.5" />
              Mis espacios
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === "todos" ? "secondary" : "ghost"}
              className="h-7.5 gap-1.5 rounded-md px-2.5 text-xs"
              onClick={() => handleViewModeChange("todos")}
            >
              <List className="size-3.5" />
              Todos los registros
            </Button>
          </div>

          {viewMode === "todos" && (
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

      {actionError && <ErrorAlert message={actionError} />}

      {viewMode === "espacios" ? (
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
              isRefreshingFolder={folderDocsQuery.isFetching}
              onRefreshFolder={() => void folderDocsQuery.refetch()}
              onUploadClick={() => {
                if (!selectedFolder) return;
                handleNavigateNew(selectedFolder);
              }}
              onSwitchToAll={() => handleViewModeChange("todos")}
            />

            {selectedFolder && (
              <FolderDocumentosTable
                items={folderDocsQuery.data?.items ?? []}
                isLoading={folderDocsQuery.isLoading}
                errorMessage={
                  folderDocsQuery.isError
                    ? getApiErrorMessage(folderDocsQuery.error)
                    : null
                }
                downloadingId={downloadingId}
                isDeleting={deleteMutation.isPending}
                onView={handleViewNode}
                onDownload={(doc) => void handleDownload(doc)}
                onBatchDownload={handleBatchDownload}
                onEditFicha={handleNavigateEdit}
                onCatalogar={handleNavigateCatalog}
                onMove={(doc) => {
                  setActionError(null);
                  setMoveError(null);
                  setMoveTarget(doc);
                }}
                onUploadVersion={(doc) => {
                  setActionError(null);
                  setVersionTarget(doc);
                }}
                onViewVersions={setHistoryTarget}
                onDelete={(doc) => {
                  setActionError(null);
                  setDeleting(doc);
                }}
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
              onMove={(doc) => {
                setActionError(null);
                setMoveError(null);
                setMoveTarget(doc);
              }}
              onDownload={(doc) => void handleDownload(doc)}
              onBatchDownload={handleBatchDownload}
              onUploadVersion={(doc) => {
                setActionError(null);
                setVersionTarget(doc);
              }}
              onViewVersions={setHistoryTarget}
              onDelete={(doc) => {
                setActionError(null);
                setDeleting(doc);
              }}
            />
          </CardContent>
        </Card>
      )}

      <UploadVersionDialog
        documento={versionTarget}
        isSubmitting={versionMutation.isPending}
        onClose={() => setVersionTarget(null)}
        onSubmit={(id, payload) =>
          versionMutation.mutate(
            { id, payload },
            {
              onSuccess: () => {
                setVersionTarget(null);
                setActionError(null);
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
      />

      <DocumentoVersionsDialog
        documento={historyTarget}
        onClose={() => setHistoryTarget(null)}
      />

      <MoveDocumentoDialog
        documento={moveTarget}
        expedientes={expedientes}
        isSubmitting={moveMutation.isPending}
        errorMessage={moveError}
        onClose={() => setMoveTarget(null)}
        onSubmit={(id, payload) => {
          setMoveError(null);
          moveMutation.mutate(
            { id, payload },
            {
              onSuccess: () => {
                setMoveTarget(null);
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
            },
            onError: (error) => {
              setDeleting(null);
              setActionError(getApiErrorMessage(error));
            },
          });
        }}
      />
    </PageContainer>
  );
}
