import { Clock, FileType, Pencil, Power, Trash2 } from "lucide-react";
import { useMemo } from "react";
import {
  ActionIconButton,
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import {
  type CatTipoDocumental,
  DISPOSICION_FINAL_LABELS,
} from "@/modules/catalogos/types/tipos-documentales.types";
import { CatalogStatusBadge } from "@/modules/catalogos/components/CatalogosUi";
import { DisposicionBadge } from "@/modules/catalogos/components/TipoDocumentalForm";
import { useTiposDocumentalesTabState } from "@/modules/catalogos/hooks/tipos-documentales-tab/useTiposDocumentalesTabState";

export function useTiposDocumentalesTabEffects(
  m0: ReturnType<typeof useTiposDocumentalesTabState>,
) {
  const {
    search,
    statusFilter,
    retentionFilter,
    setDeleting,
    togglingId,
    alertas,
    handleOpenTipoConfig,
    handleToggleActive,
  } = m0;
  const tipoColumns = useMemo<DataTableColumnDef<CatTipoDocumental>[]>(
    () => [
      {
        id: "nombre",
        accessorFn: (tipo) =>
          `${tipo.nombre} ${tipo.codigo} ${tipo.prefijoCodigo ?? ""} ${tipo.descripcion ?? ""}`,
        meta: {
          label: "Tipo documental",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo documental" />
        ),
        cell: ({ row }) => {
          const tipo = row.original;
          return (
            <button
              type="button"
              onClick={() => handleOpenTipoConfig(tipo)}
              className="group flex w-full items-center gap-2 text-left"
            >
              <div
                className={
                  tipo.activo
                    ? "flex size-6 shrink-0 items-center justify-center rounded bg-sky-500/12 text-sky-600 dark:text-sky-400"
                    : "flex size-6 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                }
              >
                <FileType className="size-3" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-foreground group-hover:text-primary group-hover:underline">
                    {tipo.nombre}
                  </span>
                  <code className="rounded bg-muted/70 px-1 py-0.2 font-mono text-[10px] text-muted-foreground">
                    {tipo.codigo}
                  </code>
                </div>
                {tipo.descripcion && (
                  <p className="line-clamp-1 text-[11px] text-muted-foreground">
                    {tipo.descripcion}
                  </p>
                )}
              </div>
            </button>
          );
        },
      },
      {
        id: "retencion",
        accessorFn: (tipo) => tipo.plazoRetencionAnios ?? -1,
        meta: { label: "Retención" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Retención" />
        ),
        cell: ({ row }) => {
          const tipo = row.original;
          if (!tipo.plazoRetencionAnios && !tipo.disposicionFinal) {
            return <span className="text-muted-foreground/50">—</span>;
          }
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {tipo.plazoRetencionAnios && (
                <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                  <Clock className="size-3 text-muted-foreground" />
                  {tipo.plazoRetencionAnios}a
                </span>
              )}
              {tipo.disposicionFinal && (
                <span title={DISPOSICION_FINAL_LABELS[tipo.disposicionFinal]}>
                  <DisposicionBadge disposicion={tipo.disposicionFinal} />
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "prefijoCodigo",
        meta: { label: "Prefijo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Prefijo" />
        ),
        cell: ({ row }) => {
          const prefijo = row.original.prefijoCodigo;
          if (!prefijo) {
            return <span className="text-muted-foreground/50">—</span>;
          }
          return (
            <code className="rounded bg-muted/70 px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
              {prefijo}
            </code>
          );
        },
      },
      {
        accessorKey: "activo",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => <CatalogStatusBadge active={row.original.activo} />,
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          headerClassName: "w-28 text-right",
          cellClassName: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const tipo = row.original;
          const isToggling = togglingId === tipo.id;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label="Editar tipo documental"
                icon={<Pencil className="size-3.5" />}
                onClick={() => handleOpenTipoConfig(tipo)}
              />
              <ActionIconButton
                label={tipo.activo ? "Desactivar tipo" : "Activar tipo"}
                icon={<Power className="size-3.5" />}
                loading={isToggling}
                disabled={Boolean(togglingId) && !isToggling}
                onClick={() => handleToggleActive(tipo)}
              />
              <ActionIconButton
                label="Eliminar tipo documental"
                icon={<Trash2 className="size-3.5" />}
                destructive
                onClick={() => setDeleting(tipo)}
              />
            </div>
          );
        },
      },
    ],
    [handleOpenTipoConfig, handleToggleActive, togglingId],
  );
  const hasAlerts =
    Boolean(alertas) &&
    ((alertas?.totalVencidos ?? 0) > 0 || (alertas?.totalProximos ?? 0) > 0);
  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "ALL" ||
    retentionFilter !== "ALL";

  return { tipoColumns, hasAlerts, hasFilters };
}
