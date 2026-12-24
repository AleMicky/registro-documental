import {
  CornerDownRight,
  Folder,
  FolderPlus,
  Pencil,
  Settings2,
  Trash2,
} from "lucide-react";
import { useGestionadoEnAd } from "@/modules/seguridad/hooks/useAcceso";
import { useMemo, useState } from "react";
import {
  ActionIconButton,
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import {
  useCreateGrupoMutation,
  useDeleteGrupoMutation,
  useGruposQuery,
  useUpdateGrupoMutation,
} from "@/modules/seguridad/hooks/useGrupos";
import type { SeguridadGrupo } from "@/modules/seguridad/types/grupos.types";
import { flattenGrupos } from "@/modules/seguridad/utils/grupos.util";

export function useGruposTabModel() {
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGrupo, setEditingGrupo] = useState<SeguridadGrupo | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [managingGrupo, setManagingGrupo] = useState<SeguridadGrupo | null>(
    null,
  );
  const [deletingGrupo, setDeletingGrupo] = useState<SeguridadGrupo | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const gruposQuery = useGruposQuery({
    search: search.trim() || undefined,
  });
  const createMutation = useCreateGrupoMutation();
  const updateMutation = useUpdateGrupoMutation();
  const deleteMutation = useDeleteGrupoMutation();
  const grupos = useMemo(() => gruposQuery.data ?? [], [gruposQuery.data]);
  const flatGrupos = useMemo(() => flattenGrupos(grupos), [grupos]);
  type FlatGrupoItem = (typeof flatGrupos)[number];
  const gestionadoEnAd = useGestionadoEnAd();
  const columns = useMemo<DataTableColumnDef<FlatGrupoItem>[]>(
    () => [
      {
        accessorKey: "name",
        meta: { label: "Nombre" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Nombre" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div
              className="flex items-center gap-2 font-medium"
              style={{ paddingLeft: `${item.depth * 18}px` }}
            >
              {item.depth > 0 ? (
                <CornerDownRight className="size-3 shrink-0 text-muted-foreground/70" />
              ) : null}
              <div className="flex size-6 shrink-0 items-center justify-center rounded bg-amber-500/12 text-amber-600 dark:text-amber-400">
                <Folder className="size-3" />
              </div>
              <span className="text-xs font-medium text-foreground">
                {item.name}
              </span>
              {item.grupo.subGroupCount > 0 && (
                <Badge
                  variant="secondary"
                  className="h-4 px-1.5 text-[10px] font-medium tabular-nums"
                >
                  {item.grupo.subGroupCount} sub
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "path",
        meta: { label: "Ruta jerárquica" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Ruta jerárquica" />
        ),
        cell: ({ row }) => (
          <code className="rounded bg-muted/70 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {row.original.path}
          </code>
        ),
      },
      {
        id: "roles",
        accessorFn: (item) => item.grupo.realmRoles.join(", "),
        meta: { label: "Roles heredados" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Roles heredados" />
        ),
        cell: ({ row }) => {
          const roles = row.original.grupo.realmRoles;
          return (
            <div className="flex flex-wrap gap-1">
              {roles.length > 0 ? (
                roles.map((roleName) => (
                  <Badge
                    key={roleName}
                    variant="outline"
                    className="h-5 border-primary/25 bg-primary/8 px-1.5 font-mono text-[10px] text-primary"
                  >
                    {roleName}
                  </Badge>
                ))
              ) : (
                <span className="text-xs italic text-muted-foreground/60">
                  Sin roles
                </span>
              )}
            </div>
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
          const item = row.original;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label="Gestionar miembros y roles"
                icon={<Settings2 className="size-3.5" />}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setManagingGrupo(item.grupo);
                }}
              />
              {!gestionadoEnAd && (
                <>
                  <ActionIconButton
                    label="Crear subgrupo"
                    icon={<FolderPlus className="size-3.5" />}
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setEditingGrupo(null);
                      setDefaultParentId(item.id);
                      setIsFormOpen(true);
                    }}
                  />
                  <ActionIconButton
                    label="Renombrar grupo"
                    icon={<Pencil className="size-3.5" />}
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setEditingGrupo(item.grupo);
                      setDefaultParentId(null);
                      setIsFormOpen(true);
                    }}
                  />
                  <ActionIconButton
                    label="Eliminar grupo"
                    icon={<Trash2 className="size-3.5" />}
                    destructive
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setDeletingGrupo(item.grupo);
                    }}
                  />
                </>
              )}
            </div>
          );
        },
      },
    ],
    [deleteMutation.isPending, gestionadoEnAd],
  );

  return {
    search,
    setSearch,
    isFormOpen,
    setIsFormOpen,
    editingGrupo,
    setEditingGrupo,
    defaultParentId,
    setDefaultParentId,
    managingGrupo,
    setManagingGrupo,
    deletingGrupo,
    setDeletingGrupo,
    actionError,
    setActionError,
    actionSuccess,
    setActionSuccess,
    gruposQuery,
    createMutation,
    updateMutation,
    deleteMutation,
    grupos,
    flatGrupos,
    columns,
  };
}
