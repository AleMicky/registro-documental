import {
  CheckCircle2,
  Pencil,
  Plus,
  Shield,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableCard,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  SearchInput,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import {
  useCreateRolMutation,
  useDeleteRolMutation,
  useRolesQuery,
  useUpdateRolMutation,
} from "../hooks/useSeguridad";
import type { SeguridadRol } from "../types/seguridad.types";
import { RoleFormDialog } from "./RoleFormDialog";
import { RoleUsersDialog } from "./RoleUsersDialog";

export function RolesTab() {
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
            <div className="flex items-center gap-2.5 py-0.5">
              <div
                className={
                  rol.isSystem
                    ? "flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
                    : rol.isProtected
                      ? "flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
                      : "flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                }
              >
                <Shield className="size-3.5" />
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
          cellClassName: "text-sm text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Descripción" />
        ),
        cell: ({ row }) =>
          row.original.description ? (
            <span>{row.original.description}</span>
          ) : (
            <span className="text-xs italic text-muted-foreground/70">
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
              className="border-border bg-muted/60 font-medium text-muted-foreground"
            >
              Sistema
            </Badge>
          ) : rol.isProtected ? (
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 font-medium text-primary"
            >
              Protegido
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 font-medium text-emerald-700 dark:text-emerald-400"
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
            <div className="flex items-center justify-end gap-1">
              <ActionIconButton
                label="Ver usuarios con este rol"
                icon={<Users className="size-4" />}
                onClick={() => setViewingUsersRol(rol)}
              />
              <ActionIconButton
                label={
                  rol.isSystem
                    ? "Los roles del sistema no se editan"
                    : "Editar descripción"
                }
                icon={<Pencil className="size-4" />}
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
                icon={<Trash2 className="size-4" />}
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

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccess}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-6 shrink-0 text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-900 dark:text-emerald-300"
            onClick={() => setActionSuccess(null)}
            aria-label="Cerrar notificación"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}

      <DataTableCard
        title="Roles del realm"
        description={`${roles.length} rol(es) disponible(s)`}
        filters={
          <Button
            size="sm"
            className="h-9"
            onClick={() => {
              setActionError(null);
              setActionSuccess(null);
              setEditingRol(null);
              setIsFormOpen(true);
            }}
          >
            <Plus className="mr-1.5 size-4" />
            Nuevo rol
          </Button>
        }
        isLoading={rolesQuery.isLoading}
        errorMessage={
          rolesQuery.isError ? getApiErrorMessage(rolesQuery.error) : null
        }
      >
        <DataTable
          columns={columns}
          data={roles}
          getRowId={(rol) => rol.id}
          toolbarLeft={
            <>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar rol por nombre..."
                className="w-full sm:w-72"
              />
              <div className="flex h-9 items-center gap-2 rounded-md border border-border/80 bg-muted/30 px-3">
                <Switch
                  id="roles-include-system"
                  checked={includeSystem}
                  onCheckedChange={setIncludeSystem}
                />
                <Label
                  htmlFor="roles-include-system"
                  className="cursor-pointer text-xs font-medium text-muted-foreground"
                >
                  Mostrar roles del sistema
                </Label>
              </div>
            </>
          }
          emptyState={
            <EmptyState
              icon={<Shield className="size-10" />}
              title="No hay roles para mostrar"
              description="Crea roles como registro_admin, registro_operador o registro_consulta."
            />
          }
        />
      </DataTableCard>

      <RoleFormDialog
        open={isFormOpen}
        editingRol={editingRol}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) setEditingRol(null);
        }}
        onCreate={(values) =>
          createMutation.mutate(
            {
              name: values.name.trim(),
              description: values.description.trim() || undefined,
            },
            {
              onSuccess: (created) => {
                setIsFormOpen(false);
                setActionError(null);
                setActionSuccess(`Rol "${created.name}" creado en Keycloak.`);
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
        onUpdate={(name, values) =>
          updateMutation.mutate(
            { name, payload: { description: values.description.trim() } },
            {
              onSuccess: (updated) => {
                setIsFormOpen(false);
                setEditingRol(null);
                setActionError(null);
                setActionSuccess(`Rol "${updated.name}" actualizado.`);
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
      />

      <RoleUsersDialog
        rol={viewingUsersRol}
        onClose={() => setViewingUsersRol(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingRol)}
        title={`Eliminar rol ${deletingRol?.name ?? ""}`}
        description="El rol será eliminado de Keycloak y dejará de aplicarse a los usuarios y grupos que lo tengan asignado."
        confirmLabel="Eliminar rol"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeletingRol(null)}
        onConfirm={() => {
          if (!deletingRol) return;
          deleteMutation.mutate(deletingRol.name, {
            onSuccess: () => {
              const name = deletingRol.name;
              setDeletingRol(null);
              setActionError(null);
              setActionSuccess(`Rol "${name}" eliminado de Keycloak.`);
            },
            onError: (error) => {
              setDeletingRol(null);
              setActionError(getApiErrorMessage(error));
            },
          });
        }}
      />
    </div>
  );
}
