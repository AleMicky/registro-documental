import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  HardDrive,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { useMemo } from "react";
import {
  DataTable,
  DataTableColumnHeader,
  ErrorAlert,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useSistemaEstadoQuery } from "../hooks/useSistema";
import { AuditoriaAlfrescoPanel } from "./AuditoriaAlfrescoPanel";
import { SistemaDiscoveryCard } from "./SistemaDiscoveryCard";
import type {
  RepositorioSistemaEstadoResponse,
  SistemaServiceHealth,
} from "../types/sistema.types";

const SERVICE_ICONS: Record<string, typeof Server> = {
  postgres: Database,
  keycloak: ShieldCheck,
  alfresco: HardDrive,
  opensearch: Search,
};

function ServiceStatusBadge({
  status,
}: {
  status: SistemaServiceHealth["status"];
}) {
  if (status === "up") {
    return (
      <Badge
        variant="outline"
        className="h-5 gap-1.5 border-emerald-500/30 bg-emerald-500/10 px-2 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
      >
        <span className="size-1.5 rounded-full bg-emerald-500" />
        Operativo
      </Badge>
    );
  }
  if (status === "degraded") {
    return (
      <Badge
        variant="outline"
        className="h-5 gap-1.5 border-amber-500/35 bg-amber-500/10 px-2 text-[10px] font-medium text-amber-700 dark:text-amber-400"
      >
        <span className="size-1.5 rounded-full bg-amber-500" />
        Degradado
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="h-5 gap-1.5 border-destructive/35 bg-destructive/10 px-2 text-[10px] font-medium text-destructive"
    >
      <span className="size-1.5 rounded-full bg-destructive" />
      Fuera de línea
    </Badge>
  );
}

function getLatencyColor(latencyMs: number, status: SistemaServiceHealth["status"]) {
  if (status === "down") return "text-destructive";
  if (latencyMs >= 500) return "text-destructive";
  if (latencyMs >= 150) return "text-amber-600 dark:text-amber-400";
  return "text-emerald-700 dark:text-emerald-400";
}

export function SistemaTab() {
  const estadoQuery = useSistemaEstadoQuery();
  const data = estadoQuery.data;

  const serviceEntries = useMemo(() => {
    if (!data) return [];
    return Object.entries(data.services) as Array<
      [keyof RepositorioSistemaEstadoResponse["services"], SistemaServiceHealth]
    >;
  }, [data]);

  const healthSummary = useMemo(() => {
    if (serviceEntries.length === 0) return null;
    const total = serviceEntries.length;
    const up = serviceEntries.filter(([, s]) => s.status === "up").length;
    const down = serviceEntries.filter(([, s]) => s.status === "down").length;
    const degraded = total - up - down;
    const overall: "up" | "degraded" | "down" =
      down > 0 ? "down" : degraded > 0 ? "degraded" : "up";
    return { total, up, down, degraded, overall };
  }, [serviceEntries]);

  const totalStorageBytes = useMemo(
    () =>
      (data?.storageByTipo ?? []).reduce((acc, row) => acc + row.bytes, 0),
    [data?.storageByTipo],
  );

  type StorageByTipoRow =
    RepositorioSistemaEstadoResponse["storageByTipo"][number];

  const storageColumns = useMemo<DataTableColumnDef<StorageByTipoRow>[]>(
    () => [
      {
        accessorKey: "tipoDocumental",
        meta: {
          label: "Tipo documental",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2.5 text-xs font-medium text-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo documental" />
        ),
        cell: ({ row }) => row.original.tipoDocumental,
      },
      {
        id: "share",
        accessorFn: (row) => row.bytes,
        meta: {
          label: "Distribución",
          headerClassName: "h-8 w-52 text-xs",
          cellClassName: "py-2.5",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Distribución" />
        ),
        cell: ({ row }) => {
          const pct =
            totalStorageBytes > 0
              ? Math.round((row.original.bytes / totalStorageBytes) * 100)
              : 0;
          return (
            <div className="flex items-center gap-2.5">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/80 transition-all duration-300"
                  style={{ width: `${Math.max(pct, row.original.bytes > 0 ? 3 : 0)}%` }}
                />
              </div>
              <span className="w-9 text-right text-[11px] text-muted-foreground tabular-nums">
                {pct}%
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "documentos",
        meta: {
          label: "Documentos",
          headerClassName: "h-8 text-right text-xs",
          cellClassName: "py-2.5 text-right text-xs tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Documentos"
            align="right"
          />
        ),
        cell: ({ row }) => row.original.documentos.toLocaleString("es-BO"),
      },
      {
        accessorKey: "bytes",
        meta: {
          label: "Volumen",
          headerClassName: "h-8 text-right text-xs",
          cellClassName:
            "py-2.5 text-right font-mono text-xs font-medium tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Volumen"
            align="right"
          />
        ),
        cell: ({ row }) => formatBytes(row.original.bytes),
      },
    ],
    [totalStorageBytes],
  );

  const hasExpiredRetention = (data?.metrics.retencionVencidos ?? 0) > 0;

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
          <div className="space-y-2">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Conectividad de servicios
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {serviceEntries.map(([key, svc]) => {
                const Icon = SERVICE_ICONS[key] ?? Server;
                return (
                  <Card key={svc.name} className="gap-0 border-border/80 py-0">
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-lg",
                              svc.status === "up" &&
                                "bg-primary/10 text-primary",
                              svc.status === "degraded" &&
                                "bg-amber-500/12 text-amber-600 dark:text-amber-400",
                              svc.status === "down" &&
                                "bg-destructive/12 text-destructive",
                            )}
                          >
                            <Icon className="size-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-foreground">
                              {svc.name}
                            </p>
                            <p
                              className={cn(
                                "font-mono text-[11px] font-medium tabular-nums",
                                getLatencyColor(svc.latencyMs, svc.status),
                              )}
                            >
                              {svc.latencyMs} ms
                            </p>
                          </div>
                        </div>
                        <ServiceStatusBadge status={svc.status} />
                      </div>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="line-clamp-2 cursor-default text-xs leading-relaxed text-muted-foreground">
                            {svc.message}
                          </p>
                        </TooltipTrigger>
                        <TooltipContent
                          side="bottom"
                          className="max-w-xs text-xs"
                        >
                          {svc.message}
                        </TooltipContent>
                      </Tooltip>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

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

          {data.discovery && <SistemaDiscoveryCard discovery={data.discovery} />}

          <AuditoriaAlfrescoPanel />
        </>
      ) : null}
    </div>
  );
}
