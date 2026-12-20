import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  HardDrive,
  Loader2,
  RefreshCw,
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
import { api, getApiErrorMessage } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";

interface SistemaServiceHealth {
  name: string;
  status: "up" | "down" | "degraded";
  latencyMs: number;
  message: string;
}

interface RepositorioSistemaEstadoResponse {
  checkedAt: string;
  services: {
    postgres: SistemaServiceHealth;
    keycloak: SistemaServiceHealth;
    alfresco: SistemaServiceHealth;
    opensearch: SistemaServiceHealth;
  };
  metrics: {
    databaseSizeBytes: number;
    totalSitios: number;
    totalExpedientes: number;
    totalDocumentos: number;
    totalBytesDocumentos: number;
    papeleraCount: number;
    papeleraBytes: number;
    retencionVencidos: number;
    retencionProximos: number;
  };
  storageByArea: Array<{
    area: string;
    documentos: number;
    bytes: number;
  }>;
}

async function fetchSistemaEstado(): Promise<RepositorioSistemaEstadoResponse> {
  const { data } = await api.get<RepositorioSistemaEstadoResponse>(
    "/repositorio/sistema/estado",
  );
  return data;
}

function StatusIcon({ status }: { status: "up" | "down" | "degraded" }) {
  if (status === "up") {
    return <CheckCircle2 className="size-4 text-emerald-600" />;
  }
  if (status === "degraded") {
    return <AlertTriangle className="size-4 text-amber-600" />;
  }
  return <XCircle className="size-4 text-destructive" />;
}

export function SistemaTab() {
  const estadoQuery = useQuery({
    queryKey: ["repositorio", "sistema-estado"],
    queryFn: fetchSistemaEstado,
  });

  const data = estadoQuery.data;

  type StorageByAreaRow = RepositorioSistemaEstadoResponse["storageByArea"][number];

  const storageColumns = useMemo<DataTableColumnDef<StorageByAreaRow>[]>(
    () => [
      {
        accessorKey: "area",
        meta: {
          label: "Área",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 text-xs font-medium",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Área" />
        ),
        cell: ({ row }) => row.original.area,
      },
      {
        accessorKey: "documentos",
        meta: {
          label: "Documentos",
          headerClassName: "h-8 text-right text-xs",
          cellClassName: "py-2 text-right text-xs tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Documentos"
            align="right"
          />
        ),
        cell: ({ row }) => row.original.documentos,
      },
      {
        accessorKey: "bytes",
        meta: {
          label: "Volumen",
          headerClassName: "h-8 text-right text-xs",
          cellClassName: "py-2 text-right font-mono text-xs tabular-nums",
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
    [],
  );

  return (
    <div className="space-y-4">
      {estadoQuery.isError && (
        <ErrorAlert message={getApiErrorMessage(estadoQuery.error)} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Activity className="size-4" />
          {data
            ? `Última comprobación: ${formatDateTime(data.checkedAt)}`
            : "Consultando servicios..."}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void estadoQuery.refetch()}
          disabled={estadoQuery.isFetching}
        >
          {estadoQuery.isFetching ? (
            <Loader2 className="mr-1.5 size-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-1.5 size-4" />
          )}
          Actualizar estado
        </Button>
      </div>

      {estadoQuery.isLoading ? (
        <Card>
          <CardContent className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Verificando conectividad con PostgreSQL, Keycloak, Alfresco y
            OpenSearch...
          </CardContent>
        </Card>
      ) : data ? (
        <>
          {/* Estado de servicios */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(data.services).map((svc) => (
              <Card key={svc.name}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-xs font-semibold">
                      {svc.name}
                    </CardTitle>
                    <StatusIcon status={svc.status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        svc.status === "up"
                          ? "secondary"
                          : svc.status === "degraded"
                            ? "outline"
                            : "destructive"
                      }
                      className="text-[10px]"
                    >
                      {svc.status === "up"
                        ? "Operativo"
                        : svc.status === "degraded"
                          ? "Degradado"
                          : "Fuera de línea"}
                    </Badge>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {svc.latencyMs} ms
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {svc.message}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Métricas operativas */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Volumen documental
                </CardTitle>
                <HardDrive className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">
                  {formatBytes(data.metrics.totalBytesDocumentos)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {data.metrics.totalDocumentos} doc(s) ·{" "}
                  {data.metrics.totalSitios} sitio(s)
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Base de datos App
                </CardTitle>
                <Database className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">
                  {formatBytes(data.metrics.databaseSizeBytes)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {data.metrics.totalExpedientes} expediente(s)
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Papelera Alfresco
                </CardTitle>
                <Trash2 className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">
                  {data.metrics.papeleraCount} elemento(s)
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(data.metrics.papeleraBytes)} recuperables
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Alertas de retención
                </CardTitle>
                <AlertTriangle className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">
                  {data.metrics.retencionVencidos} vencido(s)
                </div>
                <p className="text-xs text-muted-foreground">
                  {data.metrics.retencionProximos} próximo(s) (&le; 90 días)
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Almacenamiento por área */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">
                Uso de almacenamiento por área
              </CardTitle>
              <CardDescription className="text-xs">
                Top áreas ordenadas por volumen almacenado en Alfresco
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <DataTable
                columns={storageColumns}
                data={data.storageByArea}
                getRowId={(row) => row.area}
                showColumnToggle={false}
                searchable={data.storageByArea.length > 5}
                searchPlaceholder="Filtrar área..."
                emptyState={
                  <p className="text-xs text-muted-foreground">
                    Sin datos de almacenamiento registrados.
                  </p>
                }
              />
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
