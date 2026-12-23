import { Pencil, Shield, Trash2, Users } from "lucide-react";
import { useMemo, useState } from "react";
import {
  ActionIconButton,
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { useInicializarRolesKeycloakMutation } from "@/modules/seguridad/hooks/usePermisosGranulares";
import {
  useCreateRolMutation,
  useDeleteRolMutation,
  useRolesQuery,
  useUpdateRolMutation,
} from "@/modules/seguridad/hooks/useRoles";
import type { SeguridadRol } from "@/modules/seguridad/types/roles.types";

export function useRolesTabModel() {
  const [search, setSearch] = useState("");
  const [includeSystem, setIncludeSystem] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRol, setEditingRol] = useState<SeguridadRol | null>(null);
  const [viewingUsersRol, setViewingUsersRol] = useState<SeguridadRol | null>(
    null,
  );
  const [deletingRol, setDeletingRol] = useState<SeguridadRol | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const rolesQuery = useRolesQuery({
    search: search.trim() || undefined,
    includeSystem,
  });
  const createMutation = useCreateRolMutation();
  const updateMutation = useUpdateRolMutation();
  const deleteMutation = useDeleteRolMutation();
  const initPermisosMutation = useInicializarRolesKeycloakMutation();
  const roles = rolesQuery.data ?? [];
  const columns = useMemo<DataTableColumnDef<SeguridadRol>[]>(
    () => [
      {
        accessorKey: "name",
        meta: { label: "Nombre" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Nombre" />
        ),
        cell: ({ row }) => {
          const rol = row.original;
          return (
            <div className="flex items-center gap-2">
              <div
                className={
                  rol.isSystem
                    ? "flex size-6 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                    : rol.isProtected
                      ? "flex size-6 shrink-0 items-center justify-center rounded bg-primary/10 text-primary"
                      : "flex size-6 shrink-0 items-center justify-center rounded bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                }
              >
                <Shield className="size-3" />
              </div>
              <span className="font-mono text-xs font-medium text-foreground">
                {rol.name}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "description",
        meta: {
          label: "Descripción",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Descripción" />
        ),
        cell: ({ row }) =>
          row.original.description ? (
            <span>{row.original.description}</span>
          ) : (
            <span className="italic text-muted-foreground/60">
              Sin descripción
            </span>
          ),
      },
      {
        id: "tipo",
        accessorFn: (rol) =>
          rol.isSystem
            ? "Sistema"
            : rol.isProtected
              ? "Protegido"
              : "Personalizado",
        meta: { label: "Tipo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo" />
        ),
        cell: ({ row }) => {
          const rol = row.original;
          return rol.isSystem ? (
            <Badge
              variant="outline"
              className="h-5 border-border bg-muted/60 px-1.5 text-[11px] font-medium text-muted-foreground"
            >
              Sistema
            </Badge>
          ) : rol.isProtected ? (
            <Badge
              variant="outline"
              className="h-5 border-primary/30 bg-primary/10 px-1.5 text-[11px] font-medium text-primary"
            >
              Protegido
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="h-5 border-emerald-500/30 bg-emerald-500/10 px-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
            >
              Personalizado
            </Badge>
          );
        },
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          className: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const rol = row.original;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label="Ver usuarios con este rol"
                icon={<Users className="size-3.5" />}
                onClick={() => setViewingUsersRol(rol)}
              />
              <ActionIconButton
                label={
                  rol.isSystem
                    ? "Los roles del sistema no se editan"
                    : "Editar descripción"
                }
                icon={<Pencil className="size-3.5" />}
                disabled={rol.isSystem}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setEditingRol(rol);
                  setIsFormOpen(true);
                }}
              />
              <ActionIconButton
                label={
                  rol.isProtected
                    ? "Rol protegido, no puede eliminarse"
                    : "Eliminar rol"
                }
                icon={<Trash2 className="size-3.5" />}
                destructive
                disabled={rol.isProtected || deleteMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setDeletingRol(rol);
                }}
              />
            </div>
          );
        },
      },
    ],
    [deleteMutation.isPending],
  );

  return {
    search,
    setSearch,
    includeSystem,
    setIncludeSystem,
    isFormOpen,
    setIsFormOpen,
    editingRol,
    setEditingRol,
    viewingUsersRol,
    setViewingUsersRol,
    deletingRol,
    setDeletingRol,
    actionError,
    setActionError,
    actionSuccess,
    setActionSuccess,
    rolesQuery,
    createMutation,
    updateMutation,
    deleteMutation,
    initPermisosMutation,
    roles,
    columns,
  };
}
