import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import { CarpetaSeleccionadaCard } from "@/modules/documentos/components/CarpetaSeleccionadaCard";
import { DocumentosFilters } from "@/modules/documentos/components/DocumentosFilters";
import { DocumentosTable } from "@/modules/documentos/components/DocumentosTable";
import { FolderDocumentosTable } from "@/modules/documentos/components/FolderDocumentosTable";
import { MisEspaciosTree } from "@/modules/documentos/components/MisEspaciosTree";
import { useDocumentosPageState } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageState";
import { useDocumentosPageActions } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageActions";

interface DocumentosSectionProps {
  isEspaciosView: ReturnType<typeof useDocumentosPageState>["isEspaciosView"];
  selectedFolder: ReturnType<typeof useDocumentosPageState>["selectedFolder"];
  setActionError: ReturnType<typeof useDocumentosPageState>["setActionError"];
  setSelectedFolder: ReturnType<
    typeof useDocumentosPageState
  >["setSelectedFolder"];
  folderPermissionsQuery: ReturnType<
    typeof useDocumentosPageState
  >["folderPermissionsQuery"];
  folderDocsQuery: ReturnType<typeof useDocumentosPageState>["folderDocsQuery"];
  handleNavigateNew: ReturnType<
    typeof useDocumentosPageState
  >["handleNavigateNew"];
  handleViewModeChange: ReturnType<
    typeof useDocumentosPageState
  >["handleViewModeChange"];
  canModifyFolder: ReturnType<
    typeof useDocumentosPageActions
  >["canModifyFolder"];
  folderReadOnlyReason: ReturnType<
    typeof useDocumentosPageActions
  >["folderReadOnlyReason"];
  downloadingId: ReturnType<typeof useDocumentosPageState>["downloadingId"];
  deleteMutation: ReturnType<typeof useDocumentosPageState>["deleteMutation"];
  handleViewNode: ReturnType<typeof useDocumentosPageActions>["handleViewNode"];
  handleDownload: ReturnType<typeof useDocumentosPageState>["handleDownload"];
  handleBatchDownload: ReturnType<
    typeof useDocumentosPageActions
  >["handleBatchDownload"];
  handleNavigateEdit: ReturnType<
    typeof useDocumentosPageState
  >["handleNavigateEdit"];
  handleNavigateCatalog: ReturnType<
    typeof useDocumentosPageState
  >["handleNavigateCatalog"];
  handleOpenMove: ReturnType<typeof useDocumentosPageActions>["handleOpenMove"];
  handleOpenVersion: ReturnType<
    typeof useDocumentosPageActions
  >["handleOpenVersion"];
  setHistoryTarget: ReturnType<
    typeof useDocumentosPageState
  >["setHistoryTarget"];
  handleOpenDelete: ReturnType<
    typeof useDocumentosPageActions
  >["handleOpenDelete"];
  search: ReturnType<typeof useDocumentosPageState>["search"];
  expedienteFilter: ReturnType<
    typeof useDocumentosPageState
  >["expedienteFilter"];
  estadoFilter: ReturnType<typeof useDocumentosPageState>["estadoFilter"];
  expedientes: ReturnType<typeof useDocumentosPageActions>["expedientes"];
  setSearch: ReturnType<typeof useDocumentosPageState>["setSearch"];
  setPage: ReturnType<typeof useDocumentosPageState>["setPage"];
  handleExpedienteFilterChange: ReturnType<
    typeof useDocumentosPageState
  >["handleExpedienteFilterChange"];
  setEstadoFilter: ReturnType<typeof useDocumentosPageState>["setEstadoFilter"];
  handleResetFilters: ReturnType<
    typeof useDocumentosPageState
  >["handleResetFilters"];
  documentosQuery: ReturnType<typeof useDocumentosPageState>["documentosQuery"];
  meta: ReturnType<typeof useDocumentosPageActions>["meta"];
  items: ReturnType<typeof useDocumentosPageActions>["items"];
  handlePreviewDocumento: ReturnType<
    typeof useDocumentosPageActions
  >["handlePreviewDocumento"];
  setFlujoTarget: ReturnType<typeof useDocumentosPageState>["setFlujoTarget"];
}

export function DocumentosSection({
  isEspaciosView,
  selectedFolder,
  setActionError,
  setSelectedFolder,
  folderPermissionsQuery,
  folderDocsQuery,
  handleNavigateNew,
  handleViewModeChange,
  canModifyFolder,
  folderReadOnlyReason,
  downloadingId,
  deleteMutation,
  handleViewNode,
  handleDownload,
  handleBatchDownload,
  handleNavigateEdit,
  handleNavigateCatalog,
  handleOpenMove,
  handleOpenVersion,
  setHistoryTarget,
  handleOpenDelete,
  search,
  expedienteFilter,
  estadoFilter,
  expedientes,
  setSearch,
  setPage,
  handleExpedienteFilterChange,
  setEstadoFilter,
  handleResetFilters,
  documentosQuery,
  meta,
  items,
  handlePreviewDocumento,
  setFlujoTarget,
}: DocumentosSectionProps) {
  return (
    <>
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
    </>
  );
}
