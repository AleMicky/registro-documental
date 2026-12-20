import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Loader2, Plus, Trash2, User, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import {
  useAddSiteGroupMemberMutation,
  useAddSitePersonMemberMutation,
  useRemoveSiteGroupMemberMutation,
  useRemoveSitePersonMemberMutation,
  useSitioDetalleQuery,
  useUpdateSiteGroupMemberRoleMutation,
  useUpdateSitePersonMemberRoleMutation,
} from "../hooks/useRepositorio";
import {
  type AddSiteGroupMemberFormValues,
  addSiteGroupMemberSchema,
  type AddSitePersonMemberFormValues,
  addSitePersonMemberSchema,
} from "../schemas/repositorio.schema";
import type {
  AlfrescoSiteRole,
  RepositorioAutoridadesResponse,
  RepositorioSitio,
} from "../types/repositorio.types";

interface SitioMiembrosPanelProps {
  sitio: RepositorioSitio;
  autoridades: RepositorioAutoridadesResponse | undefined;
}

const SITE_ROLE_META: Record<
  AlfrescoSiteRole,
  { short: string; help: string }
> = {
  SiteManager: {
    short: "Administrador",
    help: "Control total del sitio: miembros, carpetas, permisos y borrado de cualquier archivo.",
  },
  SiteCollaborator: {
    short: "Colaborador",
    help: "Puede ver, subir y editar cualquier documento del sitio (no borra archivos ajenos).",
  },
  SiteContributor: {
    short: "Contribuidor",
    help: "Puede ver documentos y subir nuevos archivos (solo edita o borra los suyos).",
  },
  SiteConsumer: {
    short: "Lector",
    help: "Solo consulta y descarga de documentos del sitio.",
  },
};

const SITE_ROLE_OPTIONS: AlfrescoSiteRole[] = [
  "SiteManager",
  "SiteCollaborator",
  "SiteContributor",
  "SiteConsumer",
];

export function SitioMiembrosPanel({
  sitio,
  autoridades,
}: SitioMiembrosPanelProps) {
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const groupForm = useForm<AddSiteGroupMemberFormValues>({
    resolver: zodResolver(addSiteGroupMemberSchema),
    defaultValues: {
      groupId: "",
      role: "SiteCollaborator",
    },
  });

  const userForm = useForm<AddSitePersonMemberFormValues>({
    resolver: zodResolver(addSitePersonMemberSchema),
    defaultValues: {
      username: "",
      role: "SiteCollaborator",
    },
  });

  const watchedGroupRole = useWatch({
    control: groupForm.control,
    name: "role",
  });
  const watchedUserRole = useWatch({
    control: userForm.control,
    name: "role",
  });

  const detalleQuery = useSitioDetalleQuery(sitio.id);

  const addGroupMutation = useAddSiteGroupMemberMutation();
  const updateGroupRoleMutation = useUpdateSiteGroupMemberRoleMutation();
  const removeGroupMutation = useRemoveSiteGroupMemberMutation();

  const addUserMutation = useAddSitePersonMemberMutation();
  const updateUserRoleMutation = useUpdateSitePersonMemberRoleMutation();
  const removeUserMutation = useRemoveSitePersonMemberMutation();

  const groupMembers = useMemo(
    () => detalleQuery.data?.groupMembers ?? [],
    [detalleQuery.data?.groupMembers],
  );
  const personMembers = useMemo(
    () => detalleQuery.data?.personMembers ?? [],
    [detalleQuery.data?.personMembers],
  );

  const availableGroups = useMemo(() => {
    const existing = new Set(groupMembers.map((m) => m.id));
    return (autoridades?.groups ?? []).filter(
      (g) => g.id !== "GROUP_EVERYONE" && !existing.has(g.id),
    );
  }, [autoridades?.groups, groupMembers]);

  const availableUsers = useMemo(() => {
    const existing = new Set(personMembers.map((m) => m.id));
    return (autoridades?.users ?? []).filter((u) => !existing.has(u.id));
  }, [autoridades?.users, personMembers]);

  const isBusy =
    addGroupMutation.isPending ||
    updateGroupRoleMutation.isPending ||
    removeGroupMutation.isPending ||
    addUserMutation.isPending ||
    updateUserRoleMutation.isPending ||
    removeUserMutation.isPending;

  const handleAddGroup = (values: AddSiteGroupMemberFormValues) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    addGroupMutation.mutate(
      { siteId: sitio.id, groupId: values.groupId, role: values.role },
      {
        onSuccess: () => {
          groupForm.reset({ groupId: "", role: values.role });
          setFeedbackSuccess("Grupo agregado al sitio correctamente.");
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleUpdateGroupRole = (groupId: string, role: AlfrescoSiteRole) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    updateGroupRoleMutation.mutate(
      { siteId: sitio.id, groupId, role },
      {
        onSuccess: () => setFeedbackSuccess("Rol del grupo actualizado."),
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleRemoveGroup = (groupId: string) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    removeGroupMutation.mutate(
      { siteId: sitio.id, groupId },
      {
        onSuccess: () => setFeedbackSuccess("Grupo removido del sitio."),
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleAddUser = (values: AddSitePersonMemberFormValues) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    addUserMutation.mutate(
      { siteId: sitio.id, username: values.username, role: values.role },
      {
        onSuccess: () => {
          userForm.reset({ username: "", role: values.role });
          setFeedbackSuccess("Usuario agregado al sitio correctamente.");
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleUpdateUserRole = (username: string, role: AlfrescoSiteRole) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    updateUserRoleMutation.mutate(
      { siteId: sitio.id, username, role },
      {
        onSuccess: () => setFeedbackSuccess("Rol del usuario actualizado."),
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleRemoveUser = (username: string) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    removeUserMutation.mutate(
      { siteId: sitio.id, username },
      {
        onSuccess: () => setFeedbackSuccess("Usuario removido del sitio."),
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <Card>
      <CardHeader className="px-4 pb-3 pt-4">
        <CardTitle className="text-sm">
          2. Miembros y acceso al sitio
        </CardTitle>
        <CardDescription className="text-xs">
          Recomendado: asigna grupos organizacionales para controlar el acceso
          por área de forma centralizada.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 px-4 pb-4 pt-0">
        {feedbackError && <ErrorAlert message={feedbackError} />}
        {feedbackSuccess && (
          <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
            {feedbackSuccess}
          </div>
        )}

        {detalleQuery.isLoading ? (
          <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Cargando miembros del sitio...
          </div>
        ) : detalleQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(detalleQuery.error)} />
        ) : (
          <Tabs defaultValue="grupos" className="space-y-3">
            <TabsList className="h-8">
              <TabsTrigger value="grupos" className="text-xs">
                <Users className="size-3.5" />
                Grupos ({groupMembers.length})
              </TabsTrigger>
              <TabsTrigger value="usuarios" className="text-xs">
                <User className="size-3.5" />
                Usuarios directos ({personMembers.length})
              </TabsTrigger>
            </TabsList>

            {/* Pestaña Grupos */}
            <TabsContent value="grupos" className="space-y-3">
              <form
                onSubmit={groupForm.handleSubmit(handleAddGroup)}
                className="space-y-2.5 rounded-lg border bg-muted/25 p-3"
                noValidate
              >
                <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                  <div className="space-y-1 sm:col-span-6">
                    <Label className="text-xs text-muted-foreground">
                      Grupo organizacional
                    </Label>
                    <Controller
                      control={groupForm.control}
                      name="groupId"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy || availableGroups.length === 0}
                        >
                          <SelectTrigger className="h-9 w-full min-w-0">
                            <SelectValue
                              placeholder={
                                availableGroups.length === 0
                                  ? "Todos los grupos ya están asignados"
                                  : "Elegir grupo..."
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {availableGroups.map((group) => (
                              <SelectItem key={group.id} value={group.id}>
                                {group.displayName} ({group.id})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-3">
                    <Label className="text-xs text-muted-foreground">
                      Rol en el sitio
                    </Label>
                    <Controller
                      control={groupForm.control}
                      name="role"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy}
                        >
                          <SelectTrigger className="h-9 w-full min-w-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SITE_ROLE_OPTIONS.map((role) => (
                              <SelectItem key={role} value={role}>
                                {SITE_ROLE_META[role].short}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <Button
                      type="submit"
                      size="sm"
                      className="h-9 w-full"
                      disabled={isBusy || availableGroups.length === 0}
                    >
                      <Plus className="mr-1.5 size-4" />
                      Agregar grupo
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Info className="size-3.5 shrink-0" />
                  <span>
                    <strong>
                      {SITE_ROLE_META[watchedGroupRole]?.short ??
                        watchedGroupRole}
                      :
                    </strong>{" "}
                    {SITE_ROLE_META[watchedGroupRole]?.help}
                  </span>
                </div>

                {(groupForm.formState.errors.groupId?.message ||
                  groupForm.formState.errors.role?.message) && (
                  <p className="text-xs text-destructive">
                    {groupForm.formState.errors.groupId?.message ??
                      groupForm.formState.errors.role?.message}
                  </p>
                )}
              </form>

              {groupMembers.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No hay grupos asignados a este sitio todavía.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="h-8 text-xs">Grupo</TableHead>
                      <TableHead className="h-8 w-48 text-xs">Rol</TableHead>
                      <TableHead className="h-8 w-12 text-right text-xs">
                        Quitar
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groupMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="py-2 whitespace-normal break-words">
                          <div className="flex items-center gap-1.5 text-xs font-medium">
                            <Users className="size-3.5 shrink-0 text-muted-foreground" />
                            <span>{member.displayName}</span>
                          </div>
                          <div className="pl-5 font-mono text-[10px] text-muted-foreground">
                            {member.id}
                          </div>
                        </TableCell>
                        <TableCell className="py-2">
                          <Select
                            value={member.role}
                            onValueChange={(value) =>
                              handleUpdateGroupRole(
                                member.id,
                                value as AlfrescoSiteRole,
                              )
                            }
                            disabled={isBusy}
                          >
                            <SelectTrigger className="h-8 w-full min-w-[150px] text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {SITE_ROLE_OPTIONS.map((role) => (
                                <SelectItem key={role} value={role}>
                                  {SITE_ROLE_META[role].short}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="py-2 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveGroup(member.id)}
                            disabled={isBusy}
                            aria-label={`Quitar grupo ${member.displayName}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            {/* Pestaña Usuarios directos */}
            <TabsContent value="usuarios" className="space-y-3">
              <form
                onSubmit={userForm.handleSubmit(handleAddUser)}
                className="space-y-2.5 rounded-lg border bg-muted/25 p-3"
                noValidate
              >
                <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                  <div className="space-y-1 sm:col-span-6">
                    <Label className="text-xs text-muted-foreground">
                      Usuario de Alfresco
                    </Label>
                    <Controller
                      control={userForm.control}
                      name="username"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy || availableUsers.length === 0}
                        >
                          <SelectTrigger className="h-9 w-full min-w-0">
                            <SelectValue
                              placeholder={
                                availableUsers.length === 0
                                  ? "Todos los usuarios ya están asignados"
                                  : "Elegir usuario..."
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {availableUsers.map((user) => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.displayName || user.id} (@{user.id})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-3">
                    <Label className="text-xs text-muted-foreground">
                      Rol en el sitio
                    </Label>
                    <Controller
                      control={userForm.control}
                      name="role"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy}
                        >
                          <SelectTrigger className="h-9 w-full min-w-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SITE_ROLE_OPTIONS.map((role) => (
                              <SelectItem key={role} value={role}>
                                {SITE_ROLE_META[role].short}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <Button
                      type="submit"
                      size="sm"
                      className="h-9 w-full"
                      disabled={isBusy || availableUsers.length === 0}
                    >
                      <Plus className="mr-1.5 size-4" />
                      Agregar usuario
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Info className="size-3.5 shrink-0" />
                  <span>
                    <strong>
                      {SITE_ROLE_META[watchedUserRole]?.short ?? watchedUserRole}
                      :
                    </strong>{" "}
                    {SITE_ROLE_META[watchedUserRole]?.help}
                  </span>
                </div>

                {(userForm.formState.errors.username?.message ||
                  userForm.formState.errors.role?.message) && (
                  <p className="text-xs text-destructive">
                    {userForm.formState.errors.username?.message ??
                      userForm.formState.errors.role?.message}
                  </p>
                )}
              </form>

              {personMembers.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No hay usuarios directos asignados a este sitio.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="h-8 text-xs">Usuario</TableHead>
                      <TableHead className="h-8 w-48 text-xs">Rol</TableHead>
                      <TableHead className="h-8 w-12 text-right text-xs">
                        Quitar
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {personMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="py-2 whitespace-normal break-words">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
                            <User className="size-3.5 shrink-0 text-muted-foreground" />
                            <span>{member.displayName}</span>
                            {member.enabled === false && (
                              <Badge
                                variant="outline"
                                className="text-[10px]"
                              >
                                Deshabilitado
                              </Badge>
                            )}
                          </div>
                          <div className="pl-5 text-[11px] text-muted-foreground">
                            @{member.id}
                            {member.email ? ` · ${member.email}` : ""}
                          </div>
                        </TableCell>
                        <TableCell className="py-2">
                          <Select
                            value={member.role}
                            onValueChange={(value) =>
                              handleUpdateUserRole(
                                member.id,
                                value as AlfrescoSiteRole,
                              )
                            }
                            disabled={isBusy}
                          >
                            <SelectTrigger className="h-8 w-full min-w-[150px] text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {SITE_ROLE_OPTIONS.map((role) => (
                                <SelectItem key={role} value={role}>
                                  {SITE_ROLE_META[role].short}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="py-2 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveUser(member.id)}
                            disabled={isBusy}
                            aria-label={`Quitar usuario ${member.id}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
