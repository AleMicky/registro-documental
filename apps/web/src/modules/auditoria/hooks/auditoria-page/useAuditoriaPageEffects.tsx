import { Eye, User } from "lucide-react";
import { useMemo } from "react";
import {
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { type AuditoriaLogItem } from "@/modules/auditoria/services/auditoria.service";
import {
  extractDetailPreview,
  formatAccionLabel,
  formatCompactDateTime,
  formatRecursoTipoLabel,
  getAccionVisual,
} from "@/modules/auditoria/utils/auditoria.display";
import { useAuditoriaPageState } from "@/modules/auditoria/hooks/auditoria-page/useAuditoriaPageState";

export function useAuditoriaPageEffects(
  m0: ReturnType<typeof useAuditoriaPageState>,
) {
  const { setSelectedLog } = m0;
  const columns = useMemo<DataTableColumnDef<AuditoriaLogItem>[]>(
    () => [
      {
        accessorKey: "createdAt",
        meta: {
          label: "Fecha y hora",
          className: "w-[136px]",
          cellClassName:
            "font-mono text-[11px] text-muted-foreground tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Fecha" />
        ),
        cell: ({ row }) => (
          <span title={formatDateTime(row.original.createdAt)}>
            {formatCompactDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: "usuario",
        meta: {
          label: "Usuario",
          className: "w-[140px]",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Usuario" />
        ),
        cell: ({ row }) => (
          <div className="flex max-w-[140px] items-center gap-1.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <User className="size-3" />
            </span>
            <span
              className="truncate text-xs font-medium text-foreground"
              title={row.original.usuario}
            >
              {row.original.usuario}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "accion",
        meta: {
          label: "Acción",
          className: "w-[200px]",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Acción" />
        ),
        cell: ({ row }) => {
          const { accion } = row.original;
          const visual = getAccionVisual(accion);
          return (
            <Badge
              variant="outline"
              title={accion}
              className={cn(
                "h-5 gap-1.5 px-2 text-[11px] font-medium",
                visual.badgeClassName,
              )}
            >
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  visual.dotClassName,
                )}
              />
              {formatAccionLabel(accion)}
            </Badge>
          );
        },
      },
      {
        id: "recurso",
        accessorFn: (log) =>
          `${log.recursoTipo} ${log.recursoNombre ?? log.recursoId ?? ""}`,
        meta: {
          label: "Recurso",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Recurso" />
        ),
        cell: ({ row }) => {
          const log = row.original;
          const resourceLabel = log.recursoNombre ?? log.recursoId ?? "—";
          return (
            <div className="flex max-w-[260px] items-center gap-1.5">
              <Badge
                variant="outline"
                className="h-5 shrink-0 rounded px-1.5 text-[10px] font-medium text-muted-foreground"
              >
                {formatRecursoTipoLabel(log.recursoTipo)}
              </Badge>
              <span
                className="truncate text-xs font-medium text-foreground"
                title={resourceLabel}
              >
                {resourceLabel}
              </span>
            </div>
          );
        },
      },
      {
        id: "detalle",
        accessorFn: (log) => (log.detalle ? JSON.stringify(log.detalle) : ""),
        enableSorting: false,
        meta: {
          label: "Detalle",
        },
        header: "Detalle",
        cell: ({ row }) => {
          const { entries, remaining } = extractDetailPreview(
            row.original.detalle,
            2,
          );
          if (entries.length === 0) {
            return <span className="text-xs text-muted-foreground/60">—</span>;
          }
          return (
            <div className="flex max-w-[300px] items-center gap-1 overflow-hidden">
              {entries.map((entry) => (
                <span
                  key={entry.key}
                  title={`${entry.key}: ${entry.value}`}
                  className="inline-flex max-w-[140px] items-center gap-1 truncate rounded border border-border/60 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px]"
                >
                  <span className="shrink-0 text-muted-foreground">
                    {entry.key}:
                  </span>
                  <span className="truncate text-foreground">
                    {entry.value}
                  </span>
                </span>
              ))}
              {remaining > 0 && (
                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  +{remaining}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "ip",
        meta: {
          label: "IP",
          className: "w-[115px]",
          cellClassName: "font-mono text-[11px] text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="IP" />
        ),
        cell: ({ row }) => row.original.ip ?? "—",
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          className: "w-9 text-right",
        },
        header: () => <span className="sr-only">Ver</span>,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground hover:text-foreground"
            title="Ver detalle del evento"
            aria-label="Ver detalle del evento"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedLog(row.original);
            }}
          >
            <Eye className="size-3.5" />
          </Button>
        ),
      },
    ],
    [],
  );

  return { columns };
}
