import { useCallback } from "react";
import { AlertCircle, FileText, RefreshCw, SearchX, Upload } from "lucide-react";
import { EmptyState } from "@/components/common";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { DocumentosFilters } from "@/modules/documentos/components/DocumentosFilters";
import { DocumentosTable } from "@/modules/documentos/components/DocumentosTable";
import { DocumentosFiltrosActivos } from "@/modules/documentos/components/documentos-page/DocumentosFiltrosActivos";
import type { DocumentosViewProps } from "@/modules/documentos/components/documentos-page/DocumentosPage.types";
import { useAbrirCarpeta } from "@/modules/documentos/hooks/useAbrirCarpeta";
import type { Documento } from "@/modules/documentos/types";
import { hayFiltrosActivos } from "@/modules/documentos/utils/documentos-filtros.utils";

/** Listado paginado de todos los registros, con filtros guardados en la URL. */
export function DocumentosTodosView({ state, actions }: DocumentosViewProps) {
  const { documentosQuery, filtros, cambiarFiltros, limpiarFiltros } = state;
  const { items, meta, expedientes } = actions;
  const tipos = useTiposDocumentalesQuery(true).data ?? [];
  const { abrirCarpeta, abriendoId } = useAbrirCarpeta();
  const handleGoToFolder = useCallback(
    (doc: Documento) => abrirCarpeta(doc.alfrescoNodeId),
    [abrirCarpeta],
  );
  const filtrado = hayFiltrosActivos(filtros);
  // Se siguen viendo los resultados anteriores mientras llegan los nuevos.
  const actualizando = documentosQuery.isPlaceholderData;

  const emptyState = filtrado ? (
    <EmptyState
      icon={<SearchX />}
      title="Ningún documento coincide con los filtros"
      description="Prueba con otro texto o quita alguno de los filtros aplicados."
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={limpiarFiltros}
        >
          Limpiar filtros
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={<FileText />}
      title="Aún no hay documentos registrados"
      description="Sube el primer archivo para registrar su ficha documental."
      action={
        <Button
          type="button"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={() => state.handleNavigateNew(null)}
        >
          <Upload className="size-3.5" />
          Subir documento
        </Button>
      }
    />
  );

  return (
    <div className="min-w-0 overflow-clip rounded-xl border border-border/80 bg-card">
      <div className="space-y-2.5 border-b border-border/70 p-3">
        <DocumentosFilters
          search={state.searchText}
          filtros={filtros}
          expedientes={expedientes}
          tipos={tipos}
          onSearchChange={state.setSearch}
          onChange={cambiarFiltros}
        />
        <div className="flex min-h-6 min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <p
            aria-live="polite"
            className="text-xs font-semibold text-foreground tabular-nums"
          >
            {actualizando || !meta
              ? documentosQuery.isError
                ? null
                : "Cargando..."
              : `${meta.total} ${meta.total === 1 ? "documento" : "documentos"}`}
          </p>
          {filtrado && (
            <DocumentosFiltrosActivos
              filtros={filtros}
              expedientes={expedientes}
              tipos={tipos}
              onChange={cambiarFiltros}
              onClearSearch={state.limpiarBusqueda}
              onReset={limpiarFiltros}
            />
          )}
        </div>
      </div>

      <div
        aria-busy={actualizando}
        className={cn(
          "transition-opacity",
          documentosQuery.isLoading && "p-3",
          actualizando && "pointer-events-none opacity-60",
        )}
      >
        {documentosQuery.isError ? (
          <div role="alert" className="p-3 sm:p-4">
            <EmptyState
              icon={<AlertCircle />}
              title="No se pudieron cargar los documentos"
              description={getApiErrorMessage(documentosQuery.error)}
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={documentosQuery.isFetching}
                  onClick={() => void documentosQuery.refetch()}
                >
                  <RefreshCw
                    className={cn(
                      "size-3.5",
                      documentosQuery.isFetching && "animate-spin",
                    )}
                  />
                  Reintentar
                </Button>
              }
            />
          </div>
        ) : (
          <DocumentosTable
            items={items}
            meta={meta}
            isLoading={documentosQuery.isLoading}
            emptyState={<div className="p-3 sm:p-4">{emptyState}</div>}
            selectionScope={JSON.stringify([filtros, meta?.limit])}
            orden={filtros.orden}
            onOrdenChange={(orden) => cambiarFiltros({ orden })}
            onPageChange={state.setPage}
            onPageSizeChange={state.handlePageSizeChange}
            downloadingId={state.downloadingId}
            isDeleting={state.deleteMutation.isPending}
            onPreview={actions.handlePreviewDocumento}
            onEditFicha={state.handleNavigateEdit}
            onMove={actions.handleOpenMove}
            abriendoId={abriendoId}
            onGoToFolder={handleGoToFolder}
            onDownload={state.handleDownload}
            onBatchDownload={actions.handleBatchDownload}
            onUploadVersion={actions.handleOpenVersion}
            onViewVersions={state.setHistoryTarget}
            onOpenFlujo={state.setFlujoTarget}
            onDelete={actions.handleOpenDelete}
          />
        )}
      </div>
    </div>
  );
}
