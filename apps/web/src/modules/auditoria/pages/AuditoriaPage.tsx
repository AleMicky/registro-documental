import {
  ClipboardList,
  Download,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  DataTable,
  EmptyState,
  ErrorAlert,
  PageContainer,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { AuditoriaDetailSheet } from "@/modules/auditoria/components/AuditoriaDetailSheet";
import { PAGE_SIZE_OPTIONS } from "@/modules/auditoria/components/auditoria-page/AuditoriaPage.shared";
import { useAuditoriaPageState } from "@/modules/auditoria/hooks/auditoria-page/useAuditoriaPageState";
import { useAuditoriaPageActions } from "@/modules/auditoria/hooks/auditoria-page/useAuditoriaPageActions";
import { useAuditoriaPageEffects } from "@/modules/auditoria/hooks/auditoria-page/useAuditoriaPageEffects";
import { AuditoriaSelect } from "@/modules/auditoria/components/auditoria-page/AuditoriaSelect";

export function AuditoriaPage() {
  const m0 = useAuditoriaPageState();
  const m1 = useAuditoriaPageActions(m0);
  const m2 = useAuditoriaPageEffects(m0);
  const {
    setPage,
    selectedLog,
    setSelectedLog,
    isExporting,
    exportError,
    miAccesoQuery,
    canManageSecurity,
    form,
    currentUsuario,
    availableAcciones,
    activeDatePreset,
    auditoriaQuery,
    handleFilterSubmit,
    handleRecursoChange,
    handleAccionChange,
    handleDatePreset,
    handleReset,
    removeSingleFilter,
    handleQuickFilterByUser,
    handleQuickFilterByRecursoTipo,
    handlePageSizeChange,
    handleExportCsv,
    items,
    meta,
    activeFilterChips,
  } = m0;
  const { hasAnyFilterOrInput } = m1;
  const { columns } = m2;

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      {/* Encabezado compacto */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Auditoría Institucional
            </h1>
            {meta && (
              <Badge
                variant="secondary"
                className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
              >
                {meta.total.toLocaleString("es-BO")} evento(s)
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Trazabilidad de documentos, expedientes, seguridad, catálogos,
            sitios y permisos ACL.
          </p>
        </div>

        {canManageSecurity && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={() => void auditoriaQuery.refetch()}
              disabled={auditoriaQuery.isFetching}
              title="Actualizar bitácora"
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  auditoriaQuery.isFetching && "animate-spin",
                )}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={() => void handleExportCsv()}
              disabled={isExporting}
              title={
                activeFilterChips.length > 0
                  ? "Exportar eventos con los filtros activos"
                  : "Exportar bitácora a CSV"
              }
            >
              {isExporting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              Exportar CSV
              {activeFilterChips.length > 0 && (
                <span className="rounded bg-primary/15 px-1 font-mono text-[10px] text-primary">
                  {activeFilterChips.length}
                </span>
              )}
            </Button>
          </div>
        )}
      </div>

      {exportError && <ErrorAlert message={exportError} />}

      {miAccesoQuery.isLoading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Verificando permisos de auditoría...
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageSecurity ? (
        <Card>
          <CardContent className="flex items-start gap-3 py-5">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Acceso restringido</p>
              <p className="text-xs text-muted-foreground">
                Solo cuentas administradoras pueden consultar la bitácora de
                auditoría institucional.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden border-border/80 py-0">
          {/* Barra de filtros compacta */}
          <div className="border-b border-border/70 bg-muted/20 px-3 py-2.5">
            <AuditoriaSelect
              form={form}
              handleFilterSubmit={handleFilterSubmit}
              currentUsuario={currentUsuario}
              removeSingleFilter={removeSingleFilter}
              handleRecursoChange={handleRecursoChange}
              handleAccionChange={handleAccionChange}
              availableAcciones={availableAcciones}
              activeDatePreset={activeDatePreset}
              handleDatePreset={handleDatePreset}
              hasAnyFilterOrInput={hasAnyFilterOrInput}
              handleReset={handleReset}
            />
          </div>

          {/* Chips de filtros activos */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 bg-muted/10 px-3 py-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Filtros:
              </span>
              {activeFilterChips.map((chip) => (
                <Badge
                  key={chip.key}
                  variant="secondary"
                  className="h-5 gap-1 pr-1 pl-2 text-[11px] font-normal"
                >
                  <span className="text-muted-foreground">{chip.label}:</span>
                  <span className="font-medium text-foreground">
                    {chip.value}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSingleFilter(chip.key)}
                    aria-label={`Quitar filtro ${chip.label}`}
                    className="ml-0.5 rounded-full p-0.5 text-muted-foreground hover:bg-background/80 hover:text-foreground"
                  >
                    <X className="size-2.5" />
                  </button>
                </Badge>
              ))}
              <button
                type="button"
                onClick={handleReset}
                className="ml-1 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Limpiar todo
              </button>
            </div>
          )}

          {/* Tabla compacta */}
          <CardContent className="p-3">
            <DataTable
              columns={columns}
              data={items}
              getRowId={(log) => log.id}
              isLoading={auditoriaQuery.isLoading}
              skeletonRows={8}
              errorMessage={
                auditoriaQuery.isError
                  ? getApiErrorMessage(auditoriaQuery.error)
                  : null
              }
              initialColumnVisibility={{ ip: false }}
              tableClassName="[&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-1.5"
              onRowClick={(log) => setSelectedLog(log)}
              getRowClassName={(log) =>
                selectedLog?.id === log.id ? "bg-primary/5" : undefined
              }
              toolbarLeft={
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {auditoriaQuery.isFetching && !auditoriaQuery.isLoading ? (
                    <span className="inline-flex items-center gap-1.5 text-primary">
                      <Loader2 className="size-3 animate-spin" />
                      Actualizando registros...
                    </span>
                  ) : (
                    <span>
                      Haz clic en una fila para inspeccionar el evento completo.
                    </span>
                  )}
                </div>
              }
              serverPagination={
                meta
                  ? {
                      meta,
                      onPageChange: setPage,
                      onPageSizeChange: handlePageSizeChange,
                      pageSizeOptions: PAGE_SIZE_OPTIONS,
                    }
                  : undefined
              }
              emptyState={
                <EmptyState
                  icon={<ClipboardList className="size-9" />}
                  title={
                    activeFilterChips.length > 0
                      ? "Sin eventos para los filtros aplicados"
                      : "Sin eventos registrados"
                  }
                  description={
                    activeFilterChips.length > 0
                      ? "Intenta ampliar el rango de fechas o limpiar alguno de los criterios activos."
                      : "Las operaciones sobre documentos, expedientes, seguridad y permisos ACL aparecerán registradas aquí."
                  }
                  action={
                    activeFilterChips.length > 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={handleReset}
                      >
                        <RotateCcw className="mr-1.5 size-3.5" />
                        Limpiar filtros
                      </Button>
                    ) : undefined
                  }
                />
              }
            />
          </CardContent>
        </Card>
      )}

      <AuditoriaDetailSheet
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
        onFilterByUser={handleQuickFilterByUser}
        onFilterByRecursoTipo={handleQuickFilterByRecursoTipo}
      />
    </PageContainer>
  );
}
