import {
  CheckCircle2,
  CornerDownRight,
  Folder,
  FolderPlus,
  FolderTree,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  SearchInput,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import {
  useCreateGrupoMutation,
  useDeleteGrupoMutation,
  useGruposQuery,
  useUpdateGrupoMutation,
} from "../hooks/useGrupos";
import type { SeguridadGrupo } from "../types/grupos.types";
import type { SeguridadRol } from "../types/roles.types";
import { flattenGrupos } from "../utils/grupos.util";
import { GrupoDetailDialog } from "./GrupoDetailDialog";
import { GrupoFormDialog } from "./GrupoFormDialog";

interface GruposTabProps {
  availableRoles: SeguridadRol[];
}

export function GruposTab({ availableRoles }: GruposTabProps) {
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
            </div>
          );
        },
      },
    ],
    [deleteMutation.isPending],
  );

  return (
    <div className="space-y-3">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccess}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-5 shrink-0 text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-900 dark:text-emerald-300"
            onClick={() => setActionSuccess(null)}
            aria-label="Cerrar notificación"
          >
            <X className="size-3" />
          </Button>
        </div>
      )}

      <Card className="gap-0 border-border/80 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar grupo por nombre..."
            className="w-full sm:w-64 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2 [&_svg]:size-3.5"
          />
          <Button
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              setActionError(null);
              setActionSuccess(null);
              setEditingGrupo(null);
              setDefaultParentId(null);
              setIsFormOpen(true);
            }}
          >
            <Plus className="mr-1.5 size-3.5" />
            Nuevo grupo
          </Button>
        </div>

        <CardContent className="p-3">
          <DataTable
            columns={columns}
            data={flatGrupos}
            getRowId={(item) => item.id}
            initialPageSize={20}
            isLoading={gruposQuery.isLoading}
            errorMessage={
              gruposQuery.isError ? getApiErrorMessage(gruposQuery.error) : null
            }
            showColumnToggle={false}
            tableClassName="[&_th]:h-8 [&_td]:py-1.5"
            emptyState={
              <EmptyState
                icon={<FolderTree className="size-8" />}
                title="No hay grupos creados"
                description="Crea grupos por gerencia o unidad para asignar permisos y miembros de forma centralizada."
              />
            }
          />
        </CardContent>
      </Card>

      <GrupoFormDialog
        open={isFormOpen}
        editingGrupo={editingGrupo}
        defaultParentId={defaultParentId}
        availableGrupos={grupos}
        availableRoles={availableRoles}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) {
            setEditingGrupo(null);
            setDefaultParentId(null);
          }
        }}
        onCreate={(payload) =>
          createMutation.mutate(payload, {
            onSuccess: (created) => {
              setIsFormOpen(false);
              setDefaultParentId(null);
              setActionError(null);
              const alfrescoNote =
                created.alfrescoSynced === true
                  ? " y sincronizado con Alfresco"
                  : created.alfrescoSynced === false
                    ? " (Alfresco no disponible para sincronización automática)"
                    : "";
              setActionSuccess(
                `Grupo "${created.path}" creado en Keycloak${alfrescoNote}.`,
              );
            },
            onError: (error) => setActionError(getApiErrorMessage(error)),
          })
        }
        onUpdate={(id, name) =>
          updateMutation.mutate(
            { id, payload: { name } },
            {
              onSuccess: (updated) => {
                setIsFormOpen(false);
                setEditingGrupo(null);
                setActionError(null);
                const alfrescoNote =
                  updated.alfrescoSynced === true
                    ? " y sincronizado con Alfresco"
                    : updated.alfrescoSynced === false
                      ? " (no se pudo sincronizar en Alfresco)"
                      : "";
                setActionSuccess(
                  `Grupo renombrado a "${updated.name}"${alfrescoNote}.`,
                );
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
      />

      <GrupoDetailDialog
        grupo={managingGrupo}
        availableRoles={availableRoles}
        onClose={() => setManagingGrupo(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingGrupo)}
        title={`Eliminar grupo ${deletingGrupo?.name ?? ""}`}
        description="El grupo y sus subgrupos serán eliminados de Keycloak y de Alfresco. Los usuarios miembros conservarán sus cuentas pero perderán los permisos heredados de este grupo."
        confirmLabel="Eliminar grupo"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeletingGrupo(null)}
        onConfirm={() => {
          if (!deletingGrupo) return;
          deleteMutation.mutate(deletingGrupo.id, {
            onSuccess: () => {
              const name = deletingGrupo.name;
              setDeletingGrupo(null);
              setActionError(null);
              setActionSuccess(
                `Grupo "${name}" eliminado de Keycloak y sincronizado en Alfresco.`,
              );
            },
            onError: (error) => {
              setDeletingGrupo(null);
              setActionError(getApiErrorMessage(error));
            },
          });
        }}
      />
    </div>
  );
}
