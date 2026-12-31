import { ErrorAlert, PageContainer } from "@/components/common";
import { DocumentosCompactHeader } from "@/modules/documentos/components/documentos-page/DocumentosCompactHeader";
import { DocumentosDialogs } from "@/modules/documentos/components/documentos-page/DocumentosDialogs";
import { DocumentosEspaciosView } from "@/modules/documentos/components/documentos-page/DocumentosEspaciosView";
import { DocumentosTodosView } from "@/modules/documentos/components/documentos-page/DocumentosTodosView";
import { useDocumentosPageActions } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageActions";
import { useDocumentosPageState } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageState";

export function DocumentosPage() {
  const state = useDocumentosPageState();
  const actions = useDocumentosPageActions(state);
  const { actionError, setActionError, linkError } = state;
  const View = state.isEspaciosView
    ? DocumentosEspaciosView
    : DocumentosTodosView;

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      <DocumentosCompactHeader state={state} />

      {actionError && (
        <ErrorAlert
          message={actionError}
          onDismiss={() => setActionError(null)}
        />
      )}
      {linkError && <ErrorAlert message={linkError} />}

      <View state={state} actions={actions} />

      <DocumentosDialogs state={state} actions={actions} />
    </PageContainer>
  );
}
