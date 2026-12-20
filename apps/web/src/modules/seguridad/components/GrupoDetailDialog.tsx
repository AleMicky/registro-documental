import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Shield, UserMinus, UserPlus, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ActionIconButton, ErrorAlert, SearchInput } from "@/components/common";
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
import {
  useAddGrupoMiembrosMutation,
  useGrupoDetalleQuery,
  useRemoveGrupoMiembroMutation,
  useSyncGrupoRolesMutation,
} from "../hooks/useGrupos";
import { useUsuariosQuery } from "../hooks/useUsuarios";
import {
  type AddGrupoMiembrosFormValues,
  addGrupoMiembrosSchema,
  type SyncGrupoRolesFormValues,
  syncGrupoRolesSchema,
} from "../schemas/grupos.schema";
import type { SeguridadGrupo } from "../types/grupos.types";
import type { SeguridadRol } from "../types/roles.types";

interface GrupoDetailDialogProps {
  grupo: SeguridadGrupo | null;
  availableRoles: SeguridadRol[];
  onClose: () => void;
}

const DEFAULT_MEMBERS_VALUES: AddGrupoMiembrosFormValues = {
  userIds: [],
};

const DEFAULT_ROLES_VALUES: SyncGrupoRolesFormValues = {
  roles: [],
};

export function GrupoDetailDialog({
  grupo,
  availableRoles,
  onClose,
}: GrupoDetailDialogProps) {
  const detailQuery = useGrupoDetalleQuery(grupo?.id ?? null);
  const syncRolesMutation = useSyncGrupoRolesMutation();
  const addMembersMutation = useAddGrupoMiembrosMutation();
  const removeMemberMutation = useRemoveGrupoMiembroMutation();

  const [userSearch, setUserSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const membersForm = useForm<AddGrupoMiembrosFormValues>({
    resolver: zodResolver(addGrupoMiembrosSchema),
    defaultValues: DEFAULT_MEMBERS_VALUES,
  });

  const rolesForm = useForm<SyncGrupoRolesFormValues>({
    resolver: zodResolver(syncGrupoRolesSchema),
    defaultValues: DEFAULT_ROLES_VALUES,
  });

  const selectedNewUserIds = useWatch({
    control: membersForm.control,
    name: "userIds",
  });
  const selectedRoles = useWatch({
    control: rolesForm.control,
    name: "roles",
  });

  const candidateUsersQuery = useUsuariosQuery(
    {
      page: 1,
      limit: 25,
      search: userSearch.trim() || undefined,
    },
    Boolean(grupo),
  );

  useEffect(() => {
    if (!grupo) {
      membersForm.reset(DEFAULT_MEMBERS_VALUES);
      rolesForm.reset(DEFAULT_ROLES_VALUES);
      return;
    }

    membersForm.reset(DEFAULT_MEMBERS_VALUES);
  }, [grupo, membersForm, rolesForm]);

  useEffect(() => {
    if (grupo && detailQuery.data) {
      rolesForm.reset({
        roles: detailQuery.data.roles.map((r) => r.name),
      });
    }
  }, [grupo, detailQuery.data, rolesForm]);

  const memberIds = useMemo(
    () => new Set((detailQuery.data?.members ?? []).map((m) => m.id)),
    [detailQuery.data?.members],
  );

  const availableUsersToAdd = useMemo(
    () =>
      (candidateUsersQuery.data?.data ?? []).filter(
        (user) => !memberIds.has(user.id),
      ),
    [candidateUsersQuery.data?.data, memberIds],
  );

  const handleClose = () => {
    membersForm.reset(DEFAULT_MEMBERS_VALUES);
    rolesForm.reset(DEFAULT_ROLES_VALUES);
    setErrorMessage(null);
    setSuccessMessage(null);
    setUserSearch("");
    onClose();
  };

  const handleAddMembers = (values: AddGrupoMiembrosFormValues) => {
    if (!grupo) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    addMembersMutation.mutate(
      { id: grupo.id, userIds: values.userIds },
      {
        onSuccess: (updated) => {
          membersForm.reset(DEFAULT_MEMBERS_VALUES);
          const alfrescoNote =
            updated.alfrescoSynced === true
              ? " y sincronizados con Alfresco"
              : updated.alfrescoSynced === false
                ? " (no se pudo sincronizar con Alfresco)"
                : "";
          setSuccessMessage(`Miembro(s) agregados al grupo${alfrescoNote}.`);
        },
        onError: (error) => setErrorMessage(getApiErrorMessage(error)),
      },
    );
  };

  const handleRemoveMember = (userId: string) => {
    if (!grupo) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    removeMemberMutation.mutate(
      { id: grupo.id, userId },
      {
        onSuccess: () => {
          setSuccessMessage("Usuario removido del grupo.");
        },
        onError: (error) => setErrorMessage(getApiErrorMessage(error)),
      },
    );
  };

  const handleSaveRoles = (values: SyncGrupoRolesFormValues) => {
    if (!grupo) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    syncRolesMutation.mutate(
      { id: grupo.id, roles: values.roles },
      {
        onSuccess: () => {
          rolesForm.reset(values);
          setSuccessMessage("Roles heredados del grupo actualizados.");
        },
        onError: (error) => setErrorMessage(getApiErrorMessage(error)),
      },
    );
  };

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
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Miembros actuales
                </p>
                {(detailQuery.data?.members.length ?? 0) === 0 ? (
                  <div className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
                    Este grupo todavía no tiene usuarios asignados.
                  </div>
                ) : (
                  <div className="max-h-48 divide-y overflow-y-auto rounded-md border">
                    {detailQuery.data?.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {member.fullName}
                          </p>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {member.username}
                            {member.email ? ` · ${member.email}` : ""}
                          </p>
                        </div>
                        <ActionIconButton
                          label="Quitar del grupo"
                          icon={<UserMinus className="size-4" />}
                          destructive
                          disabled={removeMemberMutation.isPending}
                          onClick={() => handleRemoveMember(member.id)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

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
                  <Button
                    type="submit"
                    disabled={syncRolesMutation.isPending}
                  >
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
