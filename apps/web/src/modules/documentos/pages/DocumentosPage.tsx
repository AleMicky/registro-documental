import { useCallback } from "react";
import { ConfirmDialog, ErrorAlert, PageContainer } from "@/components/common";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { DocumentoPreviewDialog } from "@/modules/documentos/components/DocumentoPreviewDialog";
import { DocumentoFlujoDialog } from "@/modules/documentos/components/DocumentoFlujoDialog";
import { DocumentoVersionsDialog } from "@/modules/documentos/components/DocumentoVersionsDialog";
import { DocumentoRelacionesDialog } from "@/modules/documentos/components/relaciones/DocumentoRelacionesDialog";
import { MoveDocumentoDialog } from "@/modules/documentos/components/MoveDocumentoDialog";
import { UploadVersionDialog } from "@/modules/documentos/components/UploadVersionDialog";
import type { Documento } from "@/modules/documentos/types";
import { useDocumentosPageState } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageState";
import { useDocumentosPageActions } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageActions";
import { useAbrirCarpeta } from "@/modules/documentos/hooks/useAbrirCarpeta";
import { DocumentosCompactHeader } from "@/modules/documentos/components/documentos-page/DocumentosCompactHeader";
import { DocumentosSection } from "@/modules/documentos/components/documentos-page/DocumentosSection";

export function DocumentosPage() {
  const m0 = useDocumentosPageState();
  const m1 = useDocumentosPageActions(m0);
  const {
    navigate,
    expedienteFilter,
    selectedFolder,
    openFolder,
    isOpeningLink,
    linkError,
    page,
    setPage,
    search,
    setSearch,
    estadoFilter,
    setEstadoFilter,
    actionError,
    setActionError,
    downloadingId,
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
  } = m0;
  const {
    handleBatchDownload,
    handleViewNode,
    handlePreviewDocumento,
    handleOpenMove,
    handleOpenVersion,
    handleOpenDelete,
    items,
    meta,
    expedientes,
    canModifyFolder,
    folderReadOnlyReason,
  } = m1;
  const { abrirCarpeta } = useAbrirCarpeta();
  const handleGoToFolder = useCallback(
    (doc: Documento) => abrirCarpeta(doc.alfrescoNodeId),
    [abrirCarpeta],
  );

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      {/* Compact Header & Mode Switcher */}
      <DocumentosCompactHeader
        isTodosView={isTodosView}
        isEspaciosView={isEspaciosView}
        handleViewModeChange={handleViewModeChange}
        documentosQuery={documentosQuery}
        navigate={navigate}
        handleNavigateNew={handleNavigateNew}
      />

      {actionError && (
        <ErrorAlert
          message={actionError}
          onDismiss={() => setActionError(null)}
        />
      )}

      {linkError && <ErrorAlert message={linkError} />}
      {isOpeningLink && (
        <p role="status" className="text-xs text-muted-foreground">
          Abriendo la carpeta del enlace...
        </p>
      )}

      <DocumentosSection
        isEspaciosView={isEspaciosView}
        selectedFolder={selectedFolder}
        setActionError={setActionError}
        onOpenFolder={openFolder}
        folderPermissionsQuery={folderPermissionsQuery}
        folderDocsQuery={folderDocsQuery}
        handleNavigateNew={handleNavigateNew}
        handleViewModeChange={handleViewModeChange}
        canModifyFolder={canModifyFolder}
        folderReadOnlyReason={folderReadOnlyReason}
        downloadingId={downloadingId}
        deleteMutation={deleteMutation}
        handleViewNode={handleViewNode}
        handleDownload={handleDownload}
        handleBatchDownload={handleBatchDownload}
        handleNavigateEdit={handleNavigateEdit}
        handleNavigateCatalog={handleNavigateCatalog}
        handleOpenMove={handleOpenMove}
        handleOpenVersion={handleOpenVersion}
        setHistoryTarget={setHistoryTarget}
        handleOpenDelete={handleOpenDelete}
        search={search}
        expedienteFilter={expedienteFilter}
        estadoFilter={estadoFilter}
        expedientes={expedientes}
        setSearch={setSearch}
        setPage={setPage}
        handleExpedienteFilterChange={handleExpedienteFilterChange}
        setEstadoFilter={setEstadoFilter}
        handleResetFilters={handleResetFilters}
        documentosQuery={documentosQuery}
        meta={meta}
        items={items}
        handlePreviewDocumento={handlePreviewDocumento}
        handleGoToFolder={handleGoToFolder}
        setFlujoTarget={setFlujoTarget}
      />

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
        canModify={!isEspaciosView || canModifyFolder}
        onClose={() => setHistoryTarget(null)}
        onUploadVersion={(documento) => {
          setHistoryTarget(null);
          handleOpenVersion(documento);
        }}
      />

      <DocumentoRelacionesDialog />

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
