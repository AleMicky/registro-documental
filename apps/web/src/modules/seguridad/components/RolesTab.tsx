import { Pencil, Plus, Shield, Trash2, Users } from "lucide-react";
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
        meta: {
          label: "Nombre",
          cellClassName: "font-mono text-xs font-medium",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Nombre" />
        ),
        cell: ({ row }) => row.original.name,
      },
      {
        accessorKey: "description",
        meta: {
          label: "Descripción",
          cellClassName: "text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Descripción" />
        ),
        cell: ({ row }) => row.original.description || "Sin descripción",
      },
      {
        id: "tipo",
        accessorFn: (rol) =>
          rol.isSystem ? "Sistema" : rol.isProtected ? "Protegido" : "Personalizado",
        meta: { label: "Tipo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo" />
        ),
        cell: ({ row }) => {
          const rol = row.original;
          return rol.isSystem ? (
            <Badge variant="secondary">Sistema</Badge>
          ) : rol.isProtected ? (
            <Badge variant="default">Protegido</Badge>
          ) : (
            <Badge variant="outline">Personalizado</Badge>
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
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      <DataTableCard
        title="Roles del realm"
        description={`${roles.length} rol(es) disponible(s)`}
        filters={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar rol por nombre..."
                className="sm:max-w-sm"
              />
              <div className="flex items-center gap-2">
                <Switch
                  id="roles-include-system"
                  checked={includeSystem}
                  onCheckedChange={setIncludeSystem}
                />
                <Label
                  htmlFor="roles-include-system"
                  className="cursor-pointer text-xs text-muted-foreground"
                >
                  Mostrar roles del sistema
                </Label>
              </div>
            </div>

            <Button
              onClick={() => {
                setActionError(null);
                setActionSuccess(null);
                setEditingRol(null);
                setIsFormOpen(true);
              }}
            >
              <Plus className="mr-2 size-4" />
              Nuevo rol
            </Button>
          </div>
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
