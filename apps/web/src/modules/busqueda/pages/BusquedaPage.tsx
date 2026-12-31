import { FileSearch, Link2, RefreshCw } from "lucide-react";
import { EmptyState, ErrorAlert, PageContainer } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { DocumentoPreviewDialog } from "@/modules/documentos";
import { BusquedaActiveFilters } from "../components/BusquedaActiveFilters";
import { BusquedaEntendida } from "../components/BusquedaEntendida";
import { BusquedaResultsTable } from "../components/BusquedaResultsTable";
import { BusquedaSearchBar } from "../components/BusquedaSearchBar";
import { useAbrirCarpeta } from "@/modules/documentos/hooks/useAbrirCarpeta";
import { useBusquedaAcciones } from "../hooks/useBusquedaAcciones";
import { useBusquedaState } from "../hooks/useBusquedaState";

function copiarEnlace() {
  navigator.clipboard
    .writeText(window.location.href)
    .then(() => toast.success("Enlace de la búsqueda copiado"))
    .catch(() => toast.error("No se pudo copiar el enlace"));
}

export function BusquedaPage() {
  const busqueda = useBusquedaState();
  const acciones = useBusquedaAcciones();
  const { abrirCarpeta, abriendoId } = useAbrirCarpeta();
  const { searchQuery, hasSearched } = busqueda;
  const data = searchQuery.data;

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Búsqueda Global
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Busca dentro del contenido de los documentos (OCR) y combínalo con
            filtros de la ficha documental.
          </p>
        </div>

        {hasSearched && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={copiarEnlace}
            >
              <Link2 className="size-3.5" />
              Copiar enlace
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 px-2.5 text-xs"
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
          </div>
        )}
      </div>

      {acciones.actionError && <ErrorAlert message={acciones.actionError} />}

      <Card className="gap-0 overflow-hidden border-border/80 py-0">
        <BusquedaSearchBar
          form={busqueda.form}
          opciones={busqueda.opciones}
          filtrosActivos={busqueda.chips.filter((c) => c.key !== "q").length}
          isFetching={searchQuery.isFetching}
          hasSearched={hasSearched}
          onSubmit={busqueda.submit}
          onReset={busqueda.reset}
        />

        <BusquedaActiveFilters
          chips={busqueda.chips}
          onRemoveChip={busqueda.removeChip}
        />
        {busqueda.textoEntendido && (
          <BusquedaEntendida
            texto={busqueda.textoEntendido}
            onBuscarTalCual={busqueda.buscarTalCual}
          />
        )}

        <CardContent className="p-3">
          {hasSearched && data?.fullTextTruncado && (
            <p className="mb-2 text-xs text-muted-foreground">
              Hay más coincidencias dentro del contenido de los archivos que las
              mostradas. Acote la búsqueda con más palabras o filtros.
            </p>
          )}
          {!hasSearched ? (
            <EmptyState
              icon={<FileSearch className="size-9" />}
              title="Inicia una búsqueda global"
              description="Escribe lo que buscas: el tipo, el año o la extensión que menciones se convierten en filtros, y el resto se busca también dentro de los archivos (OCR)."
            />
          ) : (
            <BusquedaResultsTable
              items={data?.items ?? []}
              tipos={busqueda.opciones.tipos}
              sitios={busqueda.opciones.sitios}
              returnTo={busqueda.returnTo}
              pagination={
                data && {
                  meta: {
                    total: data.total,
                    page: data.page,
                    limit: data.limit,
                    totalPages: data.totalPages,
                  },
                  onPageChange: busqueda.setPage,
                  onPageSizeChange: busqueda.setLimit,
                }
              }
              isLoading={searchQuery.isLoading}
              isFetching={searchQuery.isFetching}
              errorMessage={
                searchQuery.isError
                  ? getApiErrorMessage(searchQuery.error)
                  : null
              }
              usedFullText={Boolean(data?.usedFullText)}
              downloadingId={acciones.downloadingId}
              abriendoId={abriendoId}
              onAbrirCarpeta={abrirCarpeta}
              onPreview={acciones.preview}
              onDownload={acciones.download}
              onBatchDownload={acciones.batchDownload}
              onResetFilters={busqueda.reset}
            />
          )}
        </CardContent>
      </Card>

      <DocumentoPreviewDialog
        target={acciones.previewTarget}
        onClose={acciones.closePreview}
      />
    </PageContainer>
  );
}
