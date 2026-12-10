import { Upload } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorAlert, PaginationControls } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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

  const handleDelete = (doc: Documento) => {
    const confirmed = window.confirm(
      `¿Eliminar el documento "${doc.titulo}" y mover su archivo en Alfresco a la papelera?`,
    );
    if (!confirmed) return;

    deleteMutation.mutate(doc.id, {
      onSuccess: () => setActionError(null),
      onError: (error) => setActionError(getApiErrorMessage(error)),
    });
  };

  const items = documentosQuery.data?.data ?? [];
  const meta = documentosQuery.data?.meta;
  const expedientes = expedientesQuery.data?.data ?? [];

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Documentos
            </h1>
            <AlfrescoStatusBadge />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulta, carga, descarga y versionado documental respaldado en
            Alfresco.
          </p>
        </div>

        <Button
          onClick={() => {
            setActionError(null);
            setIsUploadOpen(true);
          }}
        >
          <Upload className="mr-2 size-4" />
          Subir documento
        </Button>
      </div>

      {actionError && <ErrorAlert message={actionError} />}

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base">
                Repositorio documental
              </CardTitle>
              <CardDescription>
                {meta
                  ? `${meta.total} documento(s) registrado(s)`
                  : "Cargando documentos..."}
              </CardDescription>
            </div>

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
          </div>
        </CardHeader>

        <CardContent>
          {documentosQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : documentosQuery.isError ? (
            <ErrorAlert message={getApiErrorMessage(documentosQuery.error)} />
          ) : (
            <>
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
                onDelete={handleDelete}
              />
              {meta && (
                <PaginationControls meta={meta} onPageChange={setPage} />
              )}
            </>
          )}
        </CardContent>
      </Card>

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
    </section>
  );
}
