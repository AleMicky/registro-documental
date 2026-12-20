import { FolderTree, List, Upload } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ConfirmDialog,
  DataTableCard,
  ErrorAlert,
  PageHeader,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import {
  AlfrescoStatusBadge,
  useAlfrescoFolderPermissions,
} from "@/modules/alfresco";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import { CarpetaSeleccionadaCard } from "../components/CarpetaSeleccionadaCard";
import {
  DocumentoFichaDialog,
  type FichaDialogTarget,
} from "../components/DocumentoFichaDialog";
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
import { UploadDocumentoDialog } from "../components/UploadDocumentoDialog";
import { UploadVersionDialog } from "../components/UploadVersionDialog";
import {
  useCatalogarDocumentoMutation,
  useCreateDocumentoMutation,
  useDeleteDocumentoMutation,
  useDocumentosQuery,
  useFolderDocumentosQuery,
  useMoveDocumentoMutation,
  useUpdateDocumentoMutation,
  useUploadDocumentoVersionMutation,
} from "../hooks/useDocumentos";
import { downloadDocumento } from "../services/documentos.service";
import type {
  Documento,
  DocumentoEstado,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "../types/documento.types";

type DocumentosViewMode = "espacios" | "todos";

export function DocumentosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialExpedienteId = searchParams.get("expedienteId") ?? "ALL";

  const [viewMode, setViewMode] = useState<DocumentosViewMode>(
    initialExpedienteId !== "ALL" ? "todos" : "espacios",
  );
  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSpaceFolder | null>(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState("ALL");
  const [expedienteFilter, setExpedienteFilter] = useState(initialExpedienteId);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTargetFolder, setUploadTargetFolder] =
    useState<SelectedSpaceFolder | null>(null);
  const [fichaTarget, setFichaTarget] = useState<FichaDialogTarget | null>(
    null,
  );
  const [fichaError, setFichaError] = useState<string | null>(null);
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

  const createMutation = useCreateDocumentoMutation();
  const updateMutation = useUpdateDocumentoMutation();
  const catalogarMutation = useCatalogarDocumentoMutation();
  const moveMutation = useMoveDocumentoMutation();
  const versionMutation = useUploadDocumentoVersionMutation();
  const deleteMutation = useDeleteDocumentoMutation();

  const handleExpedienteFilterChange = (value: string) => {
    setExpedienteFilter(value);
    setPage(1);
    if (value === "ALL") {
      searchParams.delete("expedienteId");
    } else {
      searchParams.set("expedienteId", value);
    }
    setSearchParams(searchParams, { replace: true });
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
    <section className="space-y-6">
      <PageHeader
        title="Documentos"
        description="Explora tus espacios en Alfresco, verifica permisos de carga por carpeta y gestiona fichas documentales."
        badge={<AlfrescoStatusBadge />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border bg-muted/40 p-0.5">
              <Button
                type="button"
                size="sm"
                variant={viewMode === "espacios" ? "secondary" : "ghost"}
                className="h-8 text-xs"
                onClick={() => setViewMode("espacios")}
              >
                <FolderTree className="mr-1.5 size-3.5" />
                Mis espacios
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === "todos" ? "secondary" : "ghost"}
                className="h-8 text-xs"
                onClick={() => setViewMode("todos")}
              >
                <List className="mr-1.5 size-3.5" />
                Todos los registros
              </Button>
            </div>

            {viewMode === "todos" && (
              <Button
                onClick={() => {
                  setActionError(null);
                  setUploadTargetFolder(null);
                  setIsUploadOpen(true);
                }}
              >
                <Upload className="mr-2 size-4" />
                Subir documento
              </Button>
            )}
          </div>
        }
      />

      {actionError && <ErrorAlert message={actionError} />}

      {viewMode === "espacios" ? (
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <MisEspaciosTree
            selectedFolderId={selectedFolder?.folderId ?? null}
            onSelectFolder={(folder) => {
              setActionError(null);
              setSelectedFolder(folder);
            }}
          />

          <div className="min-w-0 space-y-4">
            <CarpetaSeleccionadaCard
              selectedFolder={selectedFolder}
              permissions={folderPermissionsQuery.data}
              isCheckingPermissions={folderPermissionsQuery.isFetching}
              permissionsError={
                folderPermissionsQuery.isError
                  ? getApiErrorMessage(folderPermissionsQuery.error)
                  : null
              }
              onUploadClick={() => {
                if (!selectedFolder) return;
                setActionError(null);
                setUploadTargetFolder(selectedFolder);
                setIsUploadOpen(true);
              }}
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
                viewingNodeId={null}
                downloadingId={downloadingId}
                isDeleting={deleteMutation.isPending}
                onView={handleViewNode}
                onDownload={(doc) => void handleDownload(doc)}
                onEditFicha={(doc) => {
                  setActionError(null);
                  setFichaError(null);
                  setFichaTarget({ mode: "edit", documento: doc });
                }}
                onCatalogar={(item) => {
                  setActionError(null);
                  setFichaError(null);
                  setFichaTarget({ mode: "catalog", item });
                }}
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
        <DataTableCard
          title="Repositorio documental"
          description={
            meta
              ? `${meta.total} documento(s) registrado(s)`
              : "Cargando documentos..."
          }
          filters={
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
            />
          }
          isLoading={documentosQuery.isLoading}
          errorMessage={
            documentosQuery.isError
              ? getApiErrorMessage(documentosQuery.error)
              : null
          }
          meta={meta}
          onPageChange={setPage}
        >
          <DocumentosTable
            items={items}
            downloadingId={downloadingId}
            isDeleting={deleteMutation.isPending}
            onPreview={handlePreviewDocumento}
            onEditFicha={(doc) => {
              setActionError(null);
              setFichaError(null);
              setFichaTarget({ mode: "edit", documento: doc });
            }}
            onMove={(doc) => {
              setActionError(null);
              setMoveError(null);
              setMoveTarget(doc);
            }}
            onDownload={(doc) => void handleDownload(doc)}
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
        </DataTableCard>
      )}

      <UploadDocumentoDialog
        open={isUploadOpen}
        defaultExpedienteId={
          expedienteFilter === "ALL" ? undefined : expedienteFilter
        }
        targetFolder={uploadTargetFolder}
        expedientes={expedientes}
        isSubmitting={createMutation.isPending}
        onOpenChange={(open) => {
          setIsUploadOpen(open);
          if (!open) {
            setUploadTargetFolder(null);
          }
        }}
        onSubmit={(payload) =>
          createMutation.mutate(payload, {
            onSuccess: () => {
              setIsUploadOpen(false);
              setUploadTargetFolder(null);
              setActionError(null);
            },
            onError: (error) => setActionError(getApiErrorMessage(error)),
          })
        }
      />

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

      <DocumentoFichaDialog
        target={fichaTarget}
        expedientes={expedientes}
        isSubmitting={updateMutation.isPending || catalogarMutation.isPending}
        errorMessage={fichaError}
        onClose={() => setFichaTarget(null)}
        onUpdate={(id, payload) => {
          setFichaError(null);
          updateMutation.mutate(
            { id, payload },
            {
              onSuccess: () => {
                setFichaTarget(null);
                setActionError(null);
              },
              onError: (err) => setFichaError(getApiErrorMessage(err)),
            },
          );
        }}
        onCatalog={(payload) => {
          setFichaError(null);
          catalogarMutation.mutate(payload, {
            onSuccess: () => {
              setFichaTarget(null);
              setActionError(null);
            },
            onError: (err) => setFichaError(getApiErrorMessage(err)),
          });
        }}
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
    </section>
  );
}
