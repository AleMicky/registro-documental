import { Upload } from "lucide-react";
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
import { AlfrescoStatusBadge } from "@/modules/alfresco";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import { DocumentosFilters } from "../components/DocumentosFilters";
import { DocumentosTable } from "../components/DocumentosTable";
import { DocumentoVersionsDialog } from "../components/DocumentoVersionsDialog";
import { UploadDocumentoDialog } from "../components/UploadDocumentoDialog";
import { UploadVersionDialog } from "../components/UploadVersionDialog";
import {
  useCreateDocumentoMutation,
  useDeleteDocumentoMutation,
  useDocumentosQuery,
  useUploadDocumentoVersionMutation,
} from "../hooks/useDocumentos";
import { downloadDocumento } from "../services/documentos.service";
import type { Documento, DocumentoEstado } from "../types/documento.types";

export function DocumentosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialExpedienteId = searchParams.get("expedienteId") ?? "ALL";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState("ALL");
  const [expedienteFilter, setExpedienteFilter] = useState(initialExpedienteId);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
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

  const createMutation = useCreateDocumentoMutation();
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

  const items = documentosQuery.data?.data ?? [];
  const meta = documentosQuery.data?.meta;
  const expedientes = expedientesQuery.data?.data ?? [];

  return (
    <section className="space-y-6">
      <PageHeader
        title="Documentos"
        description="Consulta, carga, descarga y versionado documental respaldado en Alfresco."
        badge={<AlfrescoStatusBadge />}
        actions={
          <Button
            onClick={() => {
              setActionError(null);
              setIsUploadOpen(true);
            }}
          >
            <Upload className="mr-2 size-4" />
            Subir documento
          </Button>
        }
      />

      {actionError && <ErrorAlert message={actionError} />}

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

      <UploadDocumentoDialog
        open={isUploadOpen}
        defaultExpedienteId={
          expedienteFilter === "ALL" ? undefined : expedienteFilter
        }
        expedientes={expedientes}
        isSubmitting={createMutation.isPending}
        onOpenChange={setIsUploadOpen}
        onSubmit={(payload) =>
          createMutation.mutate(payload, {
            onSuccess: () => {
              setIsUploadOpen(false);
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
