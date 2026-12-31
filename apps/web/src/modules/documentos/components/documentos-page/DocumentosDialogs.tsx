import { ConfirmDialog } from "@/components/common";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { DocumentoFlujoDialog } from "@/modules/documentos/components/DocumentoFlujoDialog";
import { DocumentoPreviewDialog } from "@/modules/documentos/components/DocumentoPreviewDialog";
import { DocumentoVersionsDialog } from "@/modules/documentos/components/DocumentoVersionsDialog";
import { MoveDocumentoDialog } from "@/modules/documentos/components/MoveDocumentoDialog";
import { UploadVersionDialog } from "@/modules/documentos/components/UploadVersionDialog";
import type { DocumentosViewProps } from "@/modules/documentos/components/documentos-page/DocumentosPage.types";
import { DocumentoRelacionesDialog } from "@/modules/documentos/components/relaciones/DocumentoRelacionesDialog";

/** Diálogos compartidos por las dos vistas de Documentos. */
export function DocumentosDialogs({ state, actions }: DocumentosViewProps) {
  const {
    versionMutation,
    moveMutation,
    deleteMutation,
    deleting,
    setDeleting,
    setActionError,
  } = state;
  const closeVersion = () => {
    state.setVersionTarget(null);
    state.setVersionError(null);
  };
  const closeMove = () => {
    state.setMoveTarget(null);
    state.setMoveError(null);
  };

  return (
    <>
      <UploadVersionDialog
        documento={state.versionTarget}
        isSubmitting={versionMutation.isPending}
        errorMessage={state.versionError}
        onClose={closeVersion}
        onSubmit={(id, payload) => {
          state.setVersionError(null);
          versionMutation.mutate(
            { id, payload },
            {
              onSuccess: () => {
                closeVersion();
                setActionError(null);
              },
              onError: (error) =>
                state.setVersionError(getApiErrorMessage(error)),
            },
          );
        }}
      />

      <DocumentoVersionsDialog
        documento={state.historyTarget}
        canModify={!state.isEspaciosView || actions.canModifyFolder}
        onClose={() => state.setHistoryTarget(null)}
        onUploadVersion={(documento) => {
          state.setHistoryTarget(null);
          actions.handleOpenVersion(documento);
        }}
      />

      <DocumentoRelacionesDialog />

      <DocumentoFlujoDialog
        documento={state.flujoTarget}
        open={Boolean(state.flujoTarget)}
        onOpenChange={(open) => {
          if (!open) state.setFlujoTarget(null);
        }}
      />

      <MoveDocumentoDialog
        documento={state.moveTarget}
        destinoInicial={state.moveDestino}
        expedientes={actions.expedientes}
        isSubmitting={moveMutation.isPending}
        errorMessage={state.moveError}
        onClose={closeMove}
        onSubmit={(id, payload) => {
          state.setMoveError(null);
          moveMutation.mutate(
            { id, payload },
            {
              onSuccess: () => {
                closeMove();
                setActionError(null);
              },
              onError: (error) => state.setMoveError(getApiErrorMessage(error)),
            },
          );
        }}
      />

      <DocumentoPreviewDialog
        target={state.previewTarget}
        onClose={() => state.setPreviewTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Eliminar documento "${deleting?.titulo ?? ""}"`}
        description="Se eliminará el registro del documento y su archivo en Alfresco se moverá a la papelera."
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
              const message = getApiErrorMessage(error);
              setDeleting(null);
              setActionError(message);
              toast.error("No se pudo eliminar el documento", message);
            },
          });
        }}
      />
    </>
  );
}
