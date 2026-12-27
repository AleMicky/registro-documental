import { useNivelesDocumento } from "@/modules/documentos/hooks/useNivelesDocumento";
import { useEstadosDocumento } from "@/modules/documentos/hooks/useEstadosDocumento";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileSearch, RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { EmptyState, ErrorAlert, PageContainer } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import {
  type BuscarDocumentosFormValues,
  type BuscarDocumentosParams,
  buscarDocumentosSchema,
  type Documento,
  DocumentoPreviewDialog,
  downloadDocumento,
  type PreviewDocumentTarget,
  type SearchDocumentItem,
  useBuscarDocumentosQuery,
} from "@/modules/documentos";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import { BusquedaActiveFilters } from "../components/BusquedaActiveFilters";
import { BusquedaResultsTable } from "../components/BusquedaResultsTable";
import { BusquedaSearchBar } from "../components/BusquedaSearchBar";
import {
  type ActiveFilterChip,
  ALL_VALUE,
  buildActiveFilterChips,
  buildBusquedaParams,
  DEFAULT_BUSQUEDA_FORM_VALUES,
} from "../constants/busqueda.constants";

export function BusquedaPage() {
  const [appliedParams, setAppliedParams] = useState<BuscarDocumentosParams>(
    {},
  );
  const [hasSearched, setHasSearched] = useState(false);
  const [paginacion, setPaginacion] = useState({ page: 1, limit: 25 });
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const expedientesQuery = useExpedientesSelectorQuery();
  const expedientes = useMemo(
    () => expedientesQuery.data?.data ?? [],
    [expedientesQuery.data?.data],
  );

  const tiposQuery = useTiposDocumentalesQuery(true);
  const catalogTipos = useMemo(
    () => tiposQuery.data ?? [],
    [tiposQuery.data],
  );

  const form = useForm<BuscarDocumentosFormValues>({
    resolver: zodResolver(buscarDocumentosSchema),
    defaultValues: DEFAULT_BUSQUEDA_FORM_VALUES,
  });

  const watchedValues = useWatch({ control: form.control });

  const searchQuery = useBuscarDocumentosQuery(
    { ...appliedParams, ...paginacion },
    hasSearched,
  );
  const items = searchQuery.data?.items ?? [];

  const { etiqueta: etiquetaEstado } = useEstadosDocumento();
  const { etiqueta: etiquetaNivel } = useNivelesDocumento();
  const activeChips = useMemo(
    () =>
      hasSearched
        ? buildActiveFilterChips(
            appliedParams,
            catalogTipos,
            expedientes,
            etiquetaEstado,
            etiquetaNivel,
          )
        : [],
    [appliedParams, catalogTipos, expedientes, etiquetaEstado, etiquetaNivel, hasSearched],
  );

  const hasAnyInput =
    hasSearched ||
    Boolean(watchedValues.q?.trim()) ||
    Boolean(watchedValues.palabraClave?.trim()) ||
    Boolean(watchedValues.soloVigentes) ||
    (watchedValues.tipoDocumental ?? ALL_VALUE) !== ALL_VALUE ||
    (watchedValues.especialidadCodigo ?? ALL_VALUE) !== ALL_VALUE ||
    (watchedValues.etapaCodigo ?? ALL_VALUE) !== ALL_VALUE ||
    (watchedValues.confidencialidad ?? ALL_VALUE) !== ALL_VALUE ||
    (watchedValues.estado ?? ALL_VALUE) !== ALL_VALUE ||
    (watchedValues.expedienteId ?? ALL_VALUE) !== ALL_VALUE;

  const applyParams = useCallback((params: BuscarDocumentosParams) => {
    setAppliedParams(params);
    setPaginacion((prev) => ({ ...prev, page: 1 }));
  }, []);

  const handleSubmit = useCallback((values: BuscarDocumentosFormValues) => {
    setActionError(null);
    applyParams(buildBusquedaParams(values));
    setHasSearched(true);
  }, [applyParams]);

  const handleReset = useCallback(() => {
    form.reset(DEFAULT_BUSQUEDA_FORM_VALUES);
    applyParams({});
    setHasSearched(false);
    setActionError(null);
  }, [form, applyParams]);

  const handleRemoveChip = useCallback(
    (chip: ActiveFilterChip) => {
      const key = chip.key as keyof BuscarDocumentosFormValues;
      if (key === "soloVigentes") {
        form.setValue("soloVigentes", false);
      } else if (key === "q" || key === "palabraClave") {
        form.setValue(key, "");
      } else {
        form.setValue(key, ALL_VALUE);
      }

      const nextValues = form.getValues();
      applyParams(buildBusquedaParams(nextValues));
    },
    [form, applyParams],
  );

  const handlePreview = useCallback((item: SearchDocumentItem) => {
    const doc = item.documento;
    setPreviewTarget({
      nodeId: item.alfrescoNodeId,
      fileName: item.nombreArchivo,
      title: doc?.titulo ?? item.nombreArchivo,
      mimeType: item.mimeType,
      shareUrl: item.shareUrl,
      tipoDocumental: doc?.tipoDocumental,
    });
  }, []);

  const handleDownload = useCallback((doc: Documento) => {
    setActionError(null);
    setDownloadingId(doc.id);
    void downloadDocumento(doc)
      .catch((err) => setActionError(getApiErrorMessage(err)))
      .finally(() => setDownloadingId(null));
  }, []);

  const handleBatchDownload = useCallback((docs: Documento[]) => {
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
  }, []);

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      {/* Encabezado compacto */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Búsqueda Global
            </h1>
            {hasSearched && !searchQuery.isLoading && (
              <Badge
                variant="secondary"
                className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
              >
                {searchQuery.data?.total ?? 0} documento(s)
              </Badge>
            )}
            {hasSearched && searchQuery.data?.usedFullText && (
              <Badge
                variant="outline"
                className="h-5 gap-1 border-sky-500/25 bg-sky-500/10 px-2 text-[11px] font-medium text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300"
              >
                <Sparkles className="size-2.5" />
                OCR / OpenSearch
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Busca dentro del contenido de documentos (OCR / OpenSearch)
            combinado con filtros de ficha documental.
          </p>
        </div>

        {hasSearched && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 shrink-0 gap-1.5 px-2.5 text-xs"
            onClick={() => void searchQuery.refetch()}
            disabled={searchQuery.isFetching}
          >
            <RefreshCw
              className={cn(
                "size-3.5",
                searchQuery.isFetching && "animate-spin",
              )}
            />
            Actualizar
          </Button>
        )}
      </div>

      {actionError && <ErrorAlert message={actionError} />}

      {/* Tarjeta unificada de búsqueda y resultados */}
      <Card className="gap-0 overflow-hidden border-border/80 py-0">
        <BusquedaSearchBar
          form={form}
          catalogTipos={catalogTipos}
          expedientes={expedientes}
          isFetching={searchQuery.isFetching}
          hasAnyInput={hasAnyInput}
          onSubmit={handleSubmit}
          onReset={handleReset}
        />

        <BusquedaActiveFilters
          chips={activeChips}
          onRemoveChip={handleRemoveChip}
          onClearAll={handleReset}
        />

        <CardContent className="p-3">
          {hasSearched && searchQuery.data?.fullTextTruncado && (
            <p className="mb-2 text-xs text-muted-foreground">
              Hay más coincidencias dentro del contenido de los archivos que las
              mostradas. Acote la búsqueda con más palabras o filtros.
            </p>
          )}
          {!hasSearched ? (
            <EmptyState
              icon={<FileSearch className="size-9" />}
              title="Inicia una búsqueda global"
              description="Ingresa palabras clave (busca incluso dentro de PDFs escaneados con OCR) o combina filtros de tipo documental, confidencialidad, estado y expediente."
            />
          ) : (
            <BusquedaResultsTable
              items={items}
              pagination={
                searchQuery.data && {
                  meta: {
                    total: searchQuery.data.total,
                    page: searchQuery.data.page,
                    limit: searchQuery.data.limit,
                    totalPages: searchQuery.data.totalPages,
                  },
                  onPageChange: (page) =>
                    setPaginacion((prev) => ({ ...prev, page })),
                  onPageSizeChange: (limit) =>
                    setPaginacion({ page: 1, limit }),
                }
              }
              isLoading={searchQuery.isLoading}
              isFetching={searchQuery.isFetching}
              errorMessage={
                searchQuery.isError
                  ? getApiErrorMessage(searchQuery.error)
                  : null
              }
              usedFullText={Boolean(searchQuery.data?.usedFullText)}
              downloadingId={downloadingId}
              onPreview={handlePreview}
              onDownload={handleDownload}
              onBatchDownload={handleBatchDownload}
              onResetFilters={handleReset}
            />
          )}
        </CardContent>
      </Card>

      <DocumentoPreviewDialog
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </PageContainer>
  );
}
