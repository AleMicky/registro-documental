import { CheckCircle2, KeyRound, Plus, Shield, X } from "lucide-react";
import {
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorAlert,
  SearchInput,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { RoleFormDialog } from "@/modules/seguridad/components/RoleFormDialog";
import { RoleUsersDialog } from "@/modules/seguridad/components/RoleUsersDialog";
import { useRolesTabModel } from "@/modules/seguridad/hooks/roles-tab/useRolesTabModel";

export function RolesTab() {
  const m0 = useRolesTabModel();
  const {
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
  } = m0;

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
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar rol por nombre..."
              className="w-full sm:w-64 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2 [&_svg]:size-3.5"
            />
            <div className="flex h-8 items-center gap-2 rounded-md border border-border/80 bg-muted/30 px-2.5">
              <Switch
                id="roles-include-system"
                checked={includeSystem}
                onCheckedChange={setIncludeSystem}
              />
              <Label
                htmlFor="roles-include-system"
                className="cursor-pointer text-xs font-medium text-muted-foreground"
              >
                Roles del sistema
              </Label>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              disabled={initPermisosMutation.isPending}
              onClick={() => {
                setActionError(null);
                setActionSuccess(null);
                initPermisosMutation.mutate(undefined, {
                  onSuccess: (res) => {
                    setActionSuccess(
                      res.creados.length > 0
                        ? `Roles creados en Keycloak: ${res.creados.join(", ")}.`
                        : "Todos los roles de permisos ya existen en Keycloak.",
                    );
                  },
                  onError: (err) => setActionError(getApiErrorMessage(err)),
                });
              }}
            >
              <KeyRound className="mr-1.5 size-3.5" />
              Inicializar roles permisos
            </Button>

            <Button
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                setActionError(null);
                setActionSuccess(null);
                setEditingRol(null);
                setIsFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 size-3.5" />
              Nuevo rol
            </Button>
          </div>
        </div>

        <CardContent className="p-3">
          <DataTable
            columns={columns}
            data={roles}
            getRowId={(rol) => rol.id}
            isLoading={rolesQuery.isLoading}
            errorMessage={
              rolesQuery.isError ? getApiErrorMessage(rolesQuery.error) : null
            }
            showColumnToggle={false}
            tableClassName="[&_th]:h-8 [&_td]:py-1.5"
            emptyState={
              <EmptyState
                icon={<Shield className="size-8" />}
                title="No hay roles para mostrar"
                description="Crea roles como registro_admin, registro_operador o registro_consulta."
              />
            }
          />
        </CardContent>
      </Card>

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
