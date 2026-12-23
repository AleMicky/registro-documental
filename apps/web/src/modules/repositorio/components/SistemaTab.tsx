import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  HardDrive,
  RefreshCw,
  Trash2,
  XCircle,
} from "lucide-react";
import { DataTable, ErrorAlert } from "@/components/common";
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
import { formatBytes, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AuditoriaAlfrescoPanel } from "@/modules/repositorio/components/AuditoriaAlfrescoPanel";
import { SistemaDiscoveryCard } from "@/modules/repositorio/components/SistemaDiscoveryCard";
import { useSistemaTabModel } from "@/modules/repositorio/hooks/sistema-tab/useSistemaTabModel";
import { SistemaEstadoServicios } from "@/modules/repositorio/components/sistema-tab/SistemaEstadoServicios";

export function SistemaTab() {
  const m0 = useSistemaTabModel();
  const {
    estadoQuery,
    data,
    serviceEntries,
    healthSummary,
    storageColumns,
    hasExpiredRetention,
  } = m0;

  return (
    <div className="space-y-4">
      {estadoQuery.isError && (
        <ErrorAlert message={getApiErrorMessage(estadoQuery.error)} />
      )}

      {/* Banner de resumen de salud y actualización */}
      <Card className="gap-0 border-border/80 py-0">
        <CardContent className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-3">
            {healthSummary ? (
              <div
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg",
                  healthSummary.overall === "up" &&
                    "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
                  healthSummary.overall === "degraded" &&
                    "bg-amber-500/12 text-amber-600 dark:text-amber-400",
                  healthSummary.overall === "down" &&
                    "bg-destructive/12 text-destructive",
                )}
              >
                {healthSummary.overall === "up" ? (
                  <CheckCircle2 className="size-4.5" />
                ) : healthSummary.overall === "degraded" ? (
                  <AlertTriangle className="size-4.5" />
                ) : (
                  <XCircle className="size-4.5" />
                )}
              </div>
            ) : (
              <Skeleton className="size-9 rounded-lg" />
            )}

            <div className="space-y-0.5">
              {healthSummary ? (
                <p className="text-sm font-semibold text-foreground">
                  {healthSummary.overall === "up"
                    ? `Todos los servicios operativos (${healthSummary.up}/${healthSummary.total})`
                    : healthSummary.overall === "down"
                      ? `Alerta: ${healthSummary.down} servicio(s) fuera de línea`
                      : `Atención: ${healthSummary.degraded} servicio(s) degradado(s)`}
                </p>
              ) : (
                <Skeleton className="h-4 w-56" />
              )}
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3" />
                <span>
                  {data
                    ? `Última comprobación: ${formatDateTime(data.checkedAt)}`
                    : "Consultando conectividad con los servicios..."}
                </span>
              </div>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 self-start text-xs sm:self-center"
            onClick={() => void estadoQuery.refetch()}
            disabled={estadoQuery.isFetching}
          >
            <RefreshCw
              className={cn(
                "size-3.5",
                estadoQuery.isFetching && "animate-spin",
              )}
            />
            Actualizar estado
          </Button>
        </CardContent>
      </Card>

      {estadoQuery.isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : data ? (
        <>
          {/* Estado de servicios */}
          <SistemaEstadoServicios serviceEntries={serviceEntries} />

          {/* Métricas operativas */}
          <div className="space-y-2">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Métricas operativas
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="gap-0 border-border/80 py-0">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Volumen documental
                    </span>
                    <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <HardDrive className="size-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold tracking-tight tabular-nums">
                    {formatBytes(data.metrics.totalBytesDocumentos)}
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {data.metrics.totalDocumentos.toLocaleString("es-BO")}{" "}
                    doc(s) · {data.metrics.totalSitios} sitio(s)
                  </p>
                </CardContent>
              </Card>

              <Card className="gap-0 border-border/80 py-0">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Base de datos App
                    </span>
                    <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                      <Database className="size-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold tracking-tight tabular-nums">
                    {formatBytes(data.metrics.databaseSizeBytes)}
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {data.metrics.totalExpedientes.toLocaleString("es-BO")}{" "}
                    expediente(s) registrados
                  </p>
                </CardContent>
              </Card>

              <Card className="gap-0 border-border/80 py-0">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Papelera Alfresco
                    </span>
                    <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
                      <Trash2 className="size-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold tracking-tight tabular-nums">
                    {data.metrics.papeleraCount.toLocaleString("es-BO")}
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatBytes(data.metrics.papeleraBytes)} recuperables
                  </p>
                </CardContent>
              </Card>

              <Card
                className={cn(
                  "gap-0 py-0",
                  hasExpiredRetention
                    ? "border-destructive/40 bg-destructive/[0.03]"
                    : "border-border/80",
                )}
              >
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Alertas de retención
                    </span>
                    <div
                      className={cn(
                        "flex size-8 items-center justify-center rounded-lg",
                        hasExpiredRetention
                          ? "bg-destructive/12 text-destructive"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      <AlertTriangle className="size-4" />
                    </div>
                  </div>
                  <div
                    className={cn(
                      "text-2xl font-bold tracking-tight tabular-nums",
                      hasExpiredRetention && "text-destructive",
                    )}
                  >
                    {data.metrics.retencionVencidos} vencido(s)
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {data.metrics.retencionProximos} próximo(s) (&le; 90 días)
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Almacenamiento por tipo documental */}
          <Card className="gap-0 border-border/80 py-0">
            <CardHeader className="gap-0.5 border-b border-border/70 px-4 py-3.5 sm:px-5">
              <CardTitle className="text-sm font-semibold">
                Uso de almacenamiento por tipo documental
              </CardTitle>
              <CardDescription className="text-xs">
                Distribución del espacio ocupado en Alfresco según tipo
                documental
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              <DataTable
                columns={storageColumns}
                data={data.storageByTipo}
                getRowId={(row) => row.tipoDocumental}
                showColumnToggle={false}
                searchable={data.storageByTipo.length > 5}
                searchPlaceholder="Filtrar tipo documental..."
                emptyState={
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    Sin datos de almacenamiento registrados.
                  </p>
                }
              />
            </CardContent>
          </Card>

          {data.discovery && (
            <SistemaDiscoveryCard discovery={data.discovery} />
          )}

          <AuditoriaAlfrescoPanel />
        </>
      ) : null}
    </div>
  );
}
