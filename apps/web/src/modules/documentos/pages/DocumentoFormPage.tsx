import type { DocumentoFormMode } from "@/modules/documentos/components/form/documento-form.constants";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ErrorAlert, PageContainer } from "@/components/common";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import {
  type DocumentoFormLocationState,
  DocumentoFormSkeleton,
} from "@/modules/documentos/components/form";
import { useDocumentoQuery } from "@/modules/documentos/hooks";
import { DocumentoFormWorkspace } from "@/modules/documentos/components/documento-form-page/DocumentoFormWorkspace";
import { type DocumentoFormPageProps } from "@/modules/documentos/components/documento-form-page/DocumentoFormPageProps";

export type { DocumentoFormLocationState, DocumentoFormMode };

export function DocumentoFormPage({ mode }: DocumentoFormPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { id, nodeId } = useParams<{ id?: string; nodeId?: string }>();
  const [searchParams] = useSearchParams();
  // Cambia al pulsar "Subir otro" para empezar con el formulario en blanco.
  const [intento, setIntento] = useState(0);

  const locationState = (location.state ??
    null) as DocumentoFormLocationState | null;

  const returnTo = locationState?.returnTo || "/documentos";
  const returnFolder =
    locationState?.returnFolder ?? locationState?.targetFolder ?? null;
  const defaultExpedienteId = searchParams.get("expedienteId") ?? "";

  const expedientesQuery = useExpedientesSelectorQuery();
  const expedientes = expedientesQuery.data?.data ?? [];

  const documentoQuery = useDocumentoQuery(
    mode === "edit" ? (id ?? null) : null,
    mode === "edit" ? locationState?.documento : undefined,
  );

  const handleReturn = () => {
    navigate(returnTo, {
      state: returnFolder ? { restoreFolder: returnFolder } : undefined,
    });
  };

  if (mode === "edit") {
    if (documentoQuery.isLoading) {
      return <DocumentoFormSkeleton />;
    }

    if (documentoQuery.isError || !documentoQuery.data) {
      return (
        <PageContainer className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={handleReturn}
            >
              <ArrowLeft className="size-3.5" />
              Volver a documentos
            </Button>
          </div>
          <ErrorAlert
            message={
              documentoQuery.isError
                ? getApiErrorMessage(documentoQuery.error)
                : "No se encontró el documento solicitado."
            }
          />
        </PageContainer>
      );
    }
  }

  const workspaceKey =
    mode === "edit"
      ? `edit-${documentoQuery.data?.id ?? id}`
      : mode === "catalog"
        ? `catalog-${nodeId ?? "unknown"}`
        : `create-${locationState?.targetFolder?.folderId ?? "root"}-${defaultExpedienteId}`;

  return (
    <DocumentoFormWorkspace
      key={`${workspaceKey}-${intento}`}
      mode={mode}
      documento={mode === "edit" ? (documentoQuery.data ?? null) : null}
      catalogItem={
        mode === "catalog" ? (locationState?.catalogItem ?? null) : null
      }
      catalogNodeId={mode === "catalog" ? (nodeId ?? null) : null}
      targetFolder={
        mode === "create" || mode === "catalog"
          ? (locationState?.targetFolder ?? null)
          : null
      }
      defaultExpedienteId={defaultExpedienteId}
      expedientes={expedientes}
      onBack={handleReturn}
      onSuccess={handleReturn}
      onEdit={(documento) =>
        navigate(`/documentos/${documento.id}/editar`, {
          state: { documento, returnTo, returnFolder },
        })
      }
      onNew={() => setIntento((n) => n + 1)}
    />
  );
}
