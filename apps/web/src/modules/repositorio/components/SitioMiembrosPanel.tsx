import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Loader2, Plus, Trash2, User, Users } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ActionIconButton,
  DataTable,
  DataTableColumnHeader,
  ErrorAlert,
  type DataTableColumnDef,
} from "@/components/common";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  useAddSiteGroupMemberMutation,
  useAddSitePersonMemberMutation,
  useRemoveSiteGroupMemberMutation,
  useRemoveSitePersonMemberMutation,
  useSitioDetalleQuery,
  useUpdateSiteGroupMemberRoleMutation,
  useUpdateSitePersonMemberRoleMutation,
} from "../hooks/useSitios";
import {
  type AddSiteGroupMemberFormValues,
  addSiteGroupMemberSchema,
  type AddSitePersonMemberFormValues,
  addSitePersonMemberSchema,
} from "../schemas/sitios.schema";
import type { RepositorioAutoridadesResponse } from "../types/autoridades.types";
import type {
  AlfrescoSiteRole,
  RepositorioSitio,
} from "../types/sitios.types";

interface SitioMiembrosPanelProps {
  sitio: RepositorioSitio;
  autoridades: RepositorioAutoridadesResponse | undefined;
}

const SITE_ROLE_META: Record<
  AlfrescoSiteRole,
  { short: string; help: string; dotClass: string }
> = {
  SiteManager: {
    short: "Administrador",
    help: "Control total del sitio: miembros, carpetas, permisos y borrado de cualquier archivo.",
    dotClass: "bg-primary",
  },
  SiteCollaborator: {
    short: "Colaborador",
    help: "Puede ver, subir y editar cualquier documento del sitio (no borra archivos ajenos).",
    dotClass: "bg-emerald-500",
  },
  SiteContributor: {
    short: "Contribuidor",
    help: "Puede ver documentos y subir nuevos archivos (solo edita o borra los suyos).",
    dotClass: "bg-sky-500",
  },
  SiteConsumer: {
    short: "Lector",
    help: "Solo consulta y descarga de documentos del sitio.",
    dotClass: "bg-muted-foreground/60",
  },
};

const SITE_ROLE_OPTIONS: AlfrescoSiteRole[] = [
  "SiteManager",
  "SiteCollaborator",
  "SiteContributor",
  "SiteConsumer",
];

function getInitials(displayName: string, fallbackId: string): string {
  const clean = displayName.trim();
  if (clean) {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }
  return fallbackId.slice(0, 2).toUpperCase();
}

export function SitioMiembrosPanel({
  sitio,
  autoridades,
}: SitioMiembrosPanelProps) {
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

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

  const totalMembers = groupMembers.length + personMembers.length;

  const handleAddGroup = (values: AddSiteGroupMemberFormValues) => {
    setFeedbackError(null);
    addGroupMutation.mutate(
      { siteId: sitio.id, groupId: values.groupId, role: values.role },
      {
        onSuccess: () => {
          groupForm.reset({ groupId: "", role: values.role });
          toast.success("Grupo asignado al sitio");
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleUpdateGroupRole = useCallback(
    (groupId: string, role: AlfrescoSiteRole) => {
      setFeedbackError(null);
      updateGroupRoleMutation.mutate(
        { siteId: sitio.id, groupId, role },
        {
          onSuccess: () =>
            toast.success(
              "Rol del grupo actualizado",
              `Nuevo rol: ${SITE_ROLE_META[role].short}`,
            ),
          onError: (err) => setFeedbackError(getApiErrorMessage(err)),
        },
      );
    },
    [sitio.id, updateGroupRoleMutation],
  );

  const handleRemoveGroup = useCallback(
    (groupId: string, displayName: string) => {
      setFeedbackError(null);
      removeGroupMutation.mutate(
        { siteId: sitio.id, groupId },
        {
          onSuccess: () =>
            toast.success("Grupo removido del sitio", displayName),
          onError: (err) => setFeedbackError(getApiErrorMessage(err)),
        },
      );
    },
    [removeGroupMutation, sitio.id],
  );

  const handleAddUser = (values: AddSitePersonMemberFormValues) => {
    setFeedbackError(null);
    addUserMutation.mutate(
      { siteId: sitio.id, username: values.username, role: values.role },
      {
        onSuccess: () => {
          userForm.reset({ username: "", role: values.role });
          toast.success("Usuario agregado al sitio");
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleUpdateUserRole = useCallback(
    (username: string, role: AlfrescoSiteRole) => {
      setFeedbackError(null);
      updateUserRoleMutation.mutate(
        { siteId: sitio.id, username, role },
        {
          onSuccess: () =>
            toast.success(
              "Rol del usuario actualizado",
              `Nuevo rol: ${SITE_ROLE_META[role].short}`,
            ),
          onError: (err) => setFeedbackError(getApiErrorMessage(err)),
        },
      );
    },
    [sitio.id, updateUserRoleMutation],
  );

  const handleRemoveUser = useCallback(
    (username: string, displayName: string) => {
      setFeedbackError(null);
      removeUserMutation.mutate(
        { siteId: sitio.id, username },
        {
          onSuccess: () =>
            toast.success("Usuario removido del sitio", displayName),
          onError: (err) => setFeedbackError(getApiErrorMessage(err)),
        },
      );
    },
    [removeUserMutation, sitio.id],
  );

  type GroupMemberItem = (typeof groupMembers)[number];
  type PersonMemberItem = (typeof personMembers)[number];

  const groupColumns = useMemo<DataTableColumnDef<GroupMemberItem>[]>(
    () => [
      {
        id: "grupo",
        accessorFn: (member) => `${member.displayName} ${member.id}`,
        meta: {
          label: "Grupo",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Grupo" />
        ),
        cell: ({ row }) => {
          const member = row.original;
          return (
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Users className="size-3.5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-foreground">
                  {member.displayName}
                </div>
                <div className="truncate font-mono text-[10px] text-muted-foreground">
                  {member.id}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "role",
        meta: {
          label: "Rol",
          headerClassName: "h-8 w-48 text-xs",
          cellClassName: "py-2",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Rol" />
        ),
        cell: ({ row }) => {
          const member = row.original;
          return (
            <Select
              value={member.role}
              onValueChange={(value) =>
                handleUpdateGroupRole(member.id, value as AlfrescoSiteRole)
              }
              disabled={isBusy}
            >
              <SelectTrigger className="h-8 w-full min-w-[155px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SITE_ROLE_OPTIONS.map((role) => (
                  <SelectItem key={role} value={role}>
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          SITE_ROLE_META[role].dotClass,
                        )}
                      />
                      {SITE_ROLE_META[role].short}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        },
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Quitar",
          headerClassName: "h-8 w-12 text-right text-xs",
          cellClassName: "py-2 text-right",
        },
        header: "Quitar",
        cell: ({ row }) => {
          const member = row.original;
          return (
            <ActionIconButton
              label={`Quitar grupo ${member.displayName}`}
              icon={<Trash2 className="size-3.5" />}
              destructive
              disabled={isBusy}
              onClick={() => handleRemoveGroup(member.id, member.displayName)}
            />
          );
        },
      },
    ],
    [handleRemoveGroup, handleUpdateGroupRole, isBusy],
  );

  const personColumns = useMemo<DataTableColumnDef<PersonMemberItem>[]>(
    () => [
      {
        id: "usuario",
        accessorFn: (member) =>
          `${member.displayName} ${member.id} ${member.email ?? ""}`,
        meta: {
          label: "Usuario",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Usuario" />
        ),
        cell: ({ row }) => {
          const member = row.original;
          return (
            <div className="flex items-center gap-2.5">
              <Avatar size="sm" className="border border-border/70">
                <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                  {getInitials(member.displayName, member.id)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-foreground">
                  <span className="truncate">{member.displayName}</span>
                  {member.enabled === false && (
                    <Badge
                      variant="outline"
                      className="h-4 border-border bg-muted/60 px-1.5 text-[10px] font-normal text-muted-foreground"
                    >
                      Deshabilitado
                    </Badge>
                  )}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  <span className="font-mono">@{member.id}</span>
                  {member.email ? ` · ${member.email}` : ""}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "role",
        meta: {
          label: "Rol",
          headerClassName: "h-8 w-48 text-xs",
          cellClassName: "py-2",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Rol" />
        ),
        cell: ({ row }) => {
          const member = row.original;
          return (
            <Select
              value={member.role}
              onValueChange={(value) =>
                handleUpdateUserRole(member.id, value as AlfrescoSiteRole)
              }
              disabled={isBusy}
            >
              <SelectTrigger className="h-8 w-full min-w-[155px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SITE_ROLE_OPTIONS.map((role) => (
                  <SelectItem key={role} value={role}>
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          SITE_ROLE_META[role].dotClass,
                        )}
                      />
                      {SITE_ROLE_META[role].short}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        },
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Quitar",
          headerClassName: "h-8 w-12 text-right text-xs",
          cellClassName: "py-2 text-right",
        },
        header: "Quitar",
        cell: ({ row }) => {
          const member = row.original;
          return (
            <ActionIconButton
              label={`Quitar usuario ${member.id}`}
              icon={<Trash2 className="size-3.5" />}
              destructive
              disabled={isBusy}
              onClick={() => handleRemoveUser(member.id, member.displayName)}
            />
          );
        },
      },
    ],
    [handleRemoveUser, handleUpdateUserRole, isBusy],
  );

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="gap-1 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-semibold">
              Miembros y acceso al sitio
            </CardTitle>
            {!detalleQuery.isLoading && (
              <Badge
                variant="secondary"
                className="h-5 rounded-full px-2 text-[10px] font-medium tabular-nums"
              >
                {totalMembers} asignado{totalMembers === 1 ? "" : "s"}
              </Badge>
            )}
          </div>
        </div>
        <CardDescription className="text-xs">
          Recomendado: asigna grupos organizacionales para controlar el acceso
          por área de forma centralizada.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 p-4 sm:p-5">
        {feedbackError && <ErrorAlert message={feedbackError} />}

        {detalleQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-64 rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          </div>
        ) : detalleQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(detalleQuery.error)} />
        ) : (
          <Tabs defaultValue="grupos" className="space-y-3">
            <TabsList className="h-8 gap-0.5 rounded-lg bg-muted/70 p-0.5">
              <TabsTrigger value="grupos" className="gap-1.5 px-3 text-xs">
                <Users className="size-3.5" />
                <span>Grupos</span>
                <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                  {groupMembers.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="usuarios" className="gap-1.5 px-3 text-xs">
                <User className="size-3.5" />
                <span>Usuarios directos</span>
                <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                  {personMembers.length}
                </span>
              </TabsTrigger>
            </TabsList>

            {/* Pestaña Grupos */}
            <TabsContent value="grupos" className="mt-0 space-y-3">
              <form
                onSubmit={groupForm.handleSubmit(handleAddGroup)}
                className="space-y-2.5 rounded-lg border border-border/75 bg-muted/25 p-3.5"
                noValidate
              >
                <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                  <div className="space-y-1.5 sm:col-span-6">
                    <Label className="text-xs font-medium text-muted-foreground">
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
                          <SelectTrigger className="h-9 w-full min-w-0 bg-background">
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

                  <div className="space-y-1.5 sm:col-span-3">
                    <Label className="text-xs font-medium text-muted-foreground">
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
                          <SelectTrigger className="h-9 w-full min-w-0 bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SITE_ROLE_OPTIONS.map((role) => (
                              <SelectItem key={role} value={role}>
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className={cn(
                                      "size-1.5 rounded-full",
                                      SITE_ROLE_META[role].dotClass,
                                    )}
                                  />
                                  {SITE_ROLE_META[role].short}
                                </span>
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
                      className="h-9 w-full gap-1.5"
                      disabled={isBusy || availableGroups.length === 0}
                    >
                      {addGroupMutation.isPending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Plus className="size-3.5" />
                      )}
                      Agregar grupo
                    </Button>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-md bg-background/70 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-primary/70" />
                  <span>
                    <strong className="font-medium text-foreground">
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

              <DataTable
                columns={groupColumns}
                data={groupMembers}
                getRowId={(member) => member.id}
                showColumnToggle={false}
                searchable={groupMembers.length > 5}
                searchPlaceholder="Filtrar grupos..."
                emptyState={
                  <div className="rounded-lg border border-dashed border-border/80 bg-muted/15 px-4 py-7 text-center">
                    <p className="text-xs font-medium text-foreground">
                      Sin grupos asignados
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Agrega un grupo organizacional arriba para habilitar el
                      acceso del equipo.
                    </p>
                  </div>
                }
              />
            </TabsContent>

            {/* Pestaña Usuarios directos */}
            <TabsContent value="usuarios" className="mt-0 space-y-3">
              <form
                onSubmit={userForm.handleSubmit(handleAddUser)}
                className="space-y-2.5 rounded-lg border border-border/75 bg-muted/25 p-3.5"
                noValidate
              >
                <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                  <div className="space-y-1.5 sm:col-span-6">
                    <Label className="text-xs font-medium text-muted-foreground">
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
                          <SelectTrigger className="h-9 w-full min-w-0 bg-background">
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

                  <div className="space-y-1.5 sm:col-span-3">
                    <Label className="text-xs font-medium text-muted-foreground">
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
                          <SelectTrigger className="h-9 w-full min-w-0 bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SITE_ROLE_OPTIONS.map((role) => (
                              <SelectItem key={role} value={role}>
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className={cn(
                                      "size-1.5 rounded-full",
                                      SITE_ROLE_META[role].dotClass,
                                    )}
                                  />
                                  {SITE_ROLE_META[role].short}
                                </span>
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
                      className="h-9 w-full gap-1.5"
                      disabled={isBusy || availableUsers.length === 0}
                    >
                      {addUserMutation.isPending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Plus className="size-3.5" />
                      )}
                      Agregar usuario
                    </Button>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-md bg-background/70 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-primary/70" />
                  <span>
                    <strong className="font-medium text-foreground">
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

              <DataTable
                columns={personColumns}
                data={personMembers}
                getRowId={(member) => member.id}
                showColumnToggle={false}
                searchable={personMembers.length > 5}
                searchPlaceholder="Filtrar usuarios..."
                emptyState={
                  <div className="rounded-lg border border-dashed border-border/80 bg-muted/15 px-4 py-7 text-center">
                    <p className="text-xs font-medium text-foreground">
                      Sin usuarios directos asignados
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Para excepciones puntuales, asigna un usuario arriba.
                    </p>
                  </div>
                }
              />
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
