import { useMemo } from "react";
import {
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { formatBytes } from "@/lib/format";
import { useSistemaEstadoQuery } from "@/modules/repositorio/hooks/useSistema";
import type {
  RepositorioSistemaEstadoResponse,
  SistemaServiceHealth,
} from "@/modules/repositorio/types/sistema.types";

export function useSistemaTabModel() {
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
    () => (data?.storageByTipo ?? []).reduce((acc, row) => acc + row.bytes, 0),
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
                  style={{
                    width: `${Math.max(pct, row.original.bytes > 0 ? 3 : 0)}%`,
                  }}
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

  return {
    estadoQuery,
    data,
    serviceEntries,
    healthSummary,
    storageColumns,
    hasExpiredRetention,
  };
}
