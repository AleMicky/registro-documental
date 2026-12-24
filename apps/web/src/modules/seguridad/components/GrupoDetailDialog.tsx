import { Loader2, Shield, UserPlus, Users } from "lucide-react";
import { useGestionadoEnAd } from "@/modules/seguridad/hooks/useAcceso";
import { Controller } from "react-hook-form";
import { ErrorAlert, SearchInput } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { type GrupoDetailDialogProps } from "@/modules/seguridad/components/grupo-detail-dialog/GrupoDetailDialog.shared";
import { useGrupoDetailDialogModel } from "@/modules/seguridad/hooks/grupo-detail-dialog/useGrupoDetailDialogModel";
import { GrupoDetailDialogSection } from "@/modules/seguridad/components/grupo-detail-dialog/GrupoDetailDialogSection";

export function GrupoDetailDialog({
  grupo,
  availableRoles,
  onClose,
}: GrupoDetailDialogProps) {
  const gestionadoEnAd = useGestionadoEnAd();
  const m0 = useGrupoDetailDialogModel({ grupo, availableRoles, onClose });
  const {
    detailQuery,
    syncRolesMutation,
    addMembersMutation,
    removeMemberMutation,
    userSearch,
    setUserSearch,
    errorMessage,
    successMessage,
    setSuccessMessage,
    membersForm,
    rolesForm,
    selectedNewUserIds,
    selectedRoles,
    candidateUsersQuery,
    availableUsersToAdd,
    handleClose,
    handleAddMembers,
    handleRemoveMember,
    handleSaveRoles,
  } = m0;

  return (
    <Dialog
      open={Boolean(grupo)}
      onOpenChange={(open) => !open && handleClose()}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Grupo: {grupo?.name}</DialogTitle>
          <DialogDescription className="font-mono text-xs">
            {grupo?.path}
          </DialogDescription>
        </DialogHeader>

        {errorMessage && <ErrorAlert message={errorMessage} />}
        {detailQuery.isError && (
          <ErrorAlert message={getApiErrorMessage(detailQuery.error)} />
        )}
        {successMessage && (
          <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
            {successMessage}
          </div>
        )}

        {detailQuery.isLoading ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" />
            Cargando detalle del grupo...
          </div>
        ) : (
          <Tabs defaultValue="miembros" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="miembros">
                <Users className="size-4" />
                Miembros ({detailQuery.data?.members.length ?? 0})
              </TabsTrigger>
              <TabsTrigger value="roles">
                <Shield className="size-4" />
                Roles heredados ({selectedRoles.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="miembros" className="space-y-4 pt-3">
              <GrupoDetailDialogSection
                detailQuery={detailQuery}
                removeMemberMutation={removeMemberMutation}
                handleRemoveMember={handleRemoveMember}
              />

              {!gestionadoEnAd && (
                <form
                  onSubmit={membersForm.handleSubmit(handleAddMembers)}
                  className="space-y-2 border-t pt-3"
                  noValidate
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs font-medium text-muted-foreground">
                      Agregar usuarios al grupo
                    </p>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={
                        addMembersMutation.isPending ||
                        availableUsersToAdd.length === 0
                      }
                    >
                      {addMembersMutation.isPending ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <UserPlus className="mr-1.5 size-3.5" />
                      )}
                      Agregar ({selectedNewUserIds.length})
                    </Button>
                  </div>

                  <SearchInput
                    value={userSearch}
                    onChange={setUserSearch}
                    placeholder="Buscar usuarios disponibles..."
                  />

                  <Controller
                    control={membersForm.control}
                    name="userIds"
                    render={({ field, fieldState }) => {
                      const toggleCandidateUser = (userId: string) => {
                        setSuccessMessage(null);
                        const next = field.value.includes(userId)
                          ? field.value.filter((item) => item !== userId)
                          : [...field.value, userId];
                        field.onChange(next);
                      };

                      return (
                        <div className="space-y-1.5">
                          <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-md border p-2.5">
                            {candidateUsersQuery.isLoading ? (
                              <p className="text-xs text-muted-foreground">
                                Buscando usuarios...
                              </p>
                            ) : availableUsersToAdd.length === 0 ? (
                              <p className="text-xs text-muted-foreground">
                                No hay más usuarios disponibles para agregar.
                              </p>
                            ) : (
                              availableUsersToAdd.map((user) => (
                                <label
                                  key={user.id}
                                  className="flex cursor-pointer items-center justify-between gap-2 rounded-sm p-1 hover:bg-muted/50"
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <Checkbox
                                      checked={field.value.includes(user.id)}
                                      onCheckedChange={() =>
                                        toggleCandidateUser(user.id)
                                      }
                                    />
                                    <div className="min-w-0">
                                      <p className="truncate text-xs font-medium">
                                        {user.fullName}
                                      </p>
                                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                                        {user.username}
                                      </p>
                                    </div>
                                  </div>
                                  <Badge
                                    variant={
                                      user.enabled ? "outline" : "secondary"
                                    }
                                    className="text-[10px]"
                                  >
                                    {user.enabled ? "Activo" : "Inactivo"}
                                  </Badge>
                                </label>
                              ))
                            )}
                          </div>
                          {fieldState.error?.message && (
                            <p className="text-xs text-destructive">
                              {fieldState.error.message}
                            </p>
                          )}
                        </div>
                      );
                    }}
                  />
                </form>
              )}
            </TabsContent>

            <TabsContent value="roles" className="pt-3">
              <form
                onSubmit={rolesForm.handleSubmit(handleSaveRoles)}
                className="space-y-3"
                noValidate
              >
                <p className="text-xs text-muted-foreground">
                  Todos los miembros de este grupo (y sus subgrupos) heredan
                  automáticamente los roles seleccionados.
                </p>

                <Controller
                  control={rolesForm.control}
                  name="roles"
                  render={({ field, fieldState }) => {
                    const toggleRole = (roleName: string) => {
                      setSuccessMessage(null);
                      const next = field.value.includes(roleName)
                        ? field.value.filter((item) => item !== roleName)
                        : [...field.value, roleName];
                      field.onChange(next);
                    };

                    return (
                      <div className="space-y-1.5">
                        <div className="max-h-60 space-y-2 overflow-y-auto rounded-md border p-3">
                          {availableRoles.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              No hay roles registrados en Keycloak.
                            </p>
                          ) : (
                            availableRoles.map((role) => (
                              <label
                                key={role.id}
                                className="flex cursor-pointer items-start gap-2.5 rounded-sm p-1 hover:bg-muted/50"
                              >
                                <Checkbox
                                  checked={field.value.includes(role.name)}
                                  onCheckedChange={() => toggleRole(role.name)}
                                  className="mt-0.5"
                                />
                                <span className="leading-tight">
                                  <span className="block font-mono text-xs font-medium">
                                    {role.name}
                                  </span>
                                  {role.description && (
                                    <span className="block text-xs text-muted-foreground">
                                      {role.description}
                                    </span>
                                  )}
                                </span>
                              </label>
                            ))
                          )}
                        </div>
                        {fieldState.error?.message && (
                          <p className="text-xs text-destructive">
                            {fieldState.error.message}
                          </p>
                        )}
                      </div>
                    );
                  }}
                />

                <div className="flex justify-end">
                  <Button type="submit" disabled={syncRolesMutation.isPending}>
                    {syncRolesMutation.isPending && (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    )}
                    Guardar roles del grupo
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
