import type { useTiposDocumentalesTabState } from "@/modules/catalogos/hooks/tipos-documentales-tab/useTiposDocumentalesTabState";
import { useMemo } from "react";
import {
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DisposicionBadge } from "@/modules/catalogos/components/TipoDocumentalForm";

type RetencionAlertaItem = NonNullable<
  ReturnType<typeof useTiposDocumentalesTabState>["alertas"]
>["items"][number];

export function useTiposDocumentalesTabActions() {
  const alertaColumns = useMemo<DataTableColumnDef<RetencionAlertaItem>[]>(
    () => [
      {
        id: "documento",
        accessorFn: (alerta) => `${alerta.codigo ?? ""} ${alerta.titulo}`,
        meta: { label: "Documento" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => {
          const alerta = row.original;
          return (
            <div className="min-w-0">
              <span className="font-medium text-foreground">
                {alerta.titulo}
              </span>
              {alerta.codigo && (
                <code className="ml-1.5 font-mono text-[10px] text-muted-foreground">
                  {alerta.codigo}
                </code>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "tipoDocumental",
        meta: { label: "Tipo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo" />
        ),
        cell: ({ row }) => (
          <span>
            {row.original.tipoDocumental} ({row.original.plazoRetencionAnios}a)
          </span>
        ),
      },
      {
        accessorKey: "fechaVencimiento",
        meta: { label: "Vencimiento" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Vencimiento" />
        ),
        cell: ({ row }) => {
          const alerta = row.original;
          const isVencido = alerta.estadoAlerta === "VENCIDO";
          const daysAbs = Math.abs(alerta.diasRestantes);
          return (
            <div className="flex items-center gap-1.5">
              <Badge
                variant="outline"
                className={cn(
                  "h-5 px-1.5 text-[10px] font-medium tabular-nums",
                  isVencido
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                )}
              >
                {formatDate(alerta.fechaVencimiento)}
              </Badge>
              <span
                className={cn(
                  "text-[11px] tabular-nums",
                  isVencido ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {isVencido ? `-${daysAbs}d` : `${daysAbs}d`}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "disposicionFinal",
        meta: { label: "Disposición" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Disposición" />
        ),
        cell: ({ row }) => (
          <DisposicionBadge disposicion={row.original.disposicionFinal} />
        ),
      },
    ],
    [],
  );

  return { alertaColumns };
}
