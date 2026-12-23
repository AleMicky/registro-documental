import {
  Folder,
  FolderKanban,
  Lock,
  Pencil,
  Power,
  Trash2,
} from "lucide-react";
import { useMemo } from "react";
import {
  ActionIconButton,
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { CatPlantillaCarpeta } from "@/modules/catalogos/types/plantillas.types";
import { CatalogStatusBadge } from "@/modules/catalogos/components/CatalogosUi";
import { usePlantillasTabState } from "@/modules/catalogos/hooks/plantillas-tab/usePlantillasTabState";

export function usePlantillasTabActions(
  m0: ReturnType<typeof usePlantillasTabState>,
) {
  const {
    search,
    statusFilter,
    setFormOpen,
    setEditing,
    setDeleting,
    togglingId,
    setFormError,
    handleToggleActive,
  } = m0;
  const columns = useMemo<DataTableColumnDef<CatPlantillaCarpeta>[]>(
    () => [
      {
        id: "nombre",
        accessorFn: (pl) => `${pl.nombre} ${pl.descripcion ?? ""}`,
        meta: {
          label: "Plantilla",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Plantilla" />
        ),
        cell: ({ row }) => {
          const pl = row.original;
          return (
            <div className="flex items-center gap-2">
              <div
                className={
                  pl.activo
                    ? "flex size-6 shrink-0 items-center justify-center rounded bg-amber-500/12 text-amber-600 dark:text-amber-400"
                    : "flex size-6 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                }
              >
                <FolderKanban className="size-3" />
              </div>
              <div className="min-w-0">
                <div className="font-medium text-foreground">{pl.nombre}</div>
                {pl.descripcion && (
                  <p className="line-clamp-1 text-[11px] text-muted-foreground">
                    {pl.descripcion}
                  </p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "subcarpetas",
        accessorFn: (pl) => pl.estructura.map((n) => n.name).join(" "),
        meta: {
          label: "Subcarpetas",
          cellClassName: "whitespace-normal",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Subcarpetas" />
        ),
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.estructura.map((node, idx) => (
              <Tooltip key={`${node.name}-${idx}`}>
                <TooltipTrigger asChild>
                  <Badge
                    variant="outline"
                    className={
                      node.breakInheritance
                        ? "h-5 cursor-default gap-1 border-destructive/35 bg-destructive/10 px-1.5 font-mono text-[10px] font-medium text-destructive"
                        : "h-5 cursor-default gap-1 px-1.5 font-mono text-[10px] font-medium"
                    }
                  >
                    {node.breakInheritance ? (
                      <Lock className="size-2.5 shrink-0" />
                    ) : (
                      <Folder className="size-2.5 shrink-0 text-muted-foreground" />
                    )}
                    {node.name}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-[11px] font-medium">
                    {node.title || node.name}
                  </p>
                  <p className="text-[10px] opacity-85">
                    {node.breakInheritance
                      ? "Rompe herencia ACL"
                      : "Hereda permisos"}
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        ),
      },
      {
        accessorKey: "activo",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <CatalogStatusBadge
            active={row.original.activo}
            activeLabel="Activa"
            inactiveLabel="Inactiva"
          />
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          headerClassName: "w-24 text-right",
          cellClassName: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const pl = row.original;
          const isToggling = togglingId === pl.id;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label={pl.activo ? "Desactivar plantilla" : "Activar plantilla"}
                icon={<Power className="size-3.5" />}
                loading={isToggling}
                disabled={Boolean(togglingId) && !isToggling}
                onClick={() => handleToggleActive(pl)}
              />
              <ActionIconButton
                label="Editar plantilla"
                icon={<Pencil className="size-3.5" />}
                onClick={() => {
                  setFormError(null);
                  setEditing(pl);
                  setFormOpen(true);
                }}
              />
              <ActionIconButton
                label="Eliminar plantilla"
                icon={<Trash2 className="size-3.5" />}
                destructive
                onClick={() => setDeleting(pl)}
              />
            </div>
          );
        },
      },
    ],
    [handleToggleActive, togglingId],
  );
  const hasFilters = search.trim().length > 0 || statusFilter !== "ALL";

  return { columns, hasFilters };
}
