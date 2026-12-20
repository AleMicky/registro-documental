import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2, User, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  type AlfrescoSiteRole,
  type RepositorioAutoridadesResponse,
  type RepositorioSitio,
  SITE_ROLE_LABELS,
} from "../types/repositorio.types";

interface SitioMiembrosDialogProps {
  sitio: RepositorioSitio | null;
  autoridades: RepositorioAutoridadesResponse | undefined;
  onClose: () => void;
}

const SITE_ROLE_OPTIONS: AlfrescoSiteRole[] = [
  "SiteManager",
  "SiteCollaborator",
  "SiteContributor",
  "SiteConsumer",
];

export function SitioMiembrosDialog({
  sitio,
  autoridades,
  onClose,
}: SitioMiembrosDialogProps) {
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

  const detalleQuery = useSitioDetalleQuery(sitio?.id ?? null);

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
    if (!sitio) return;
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
    if (!sitio) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);
    updateGroupRoleMutation.mutate(
      { siteId: sitio.id, groupId, role },
      {
        onSuccess: () =>
          setFeedbackSuccess("Rol del grupo actualizado correctamente."),
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleRemoveGroup = (groupId: string) => {
    if (!sitio) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);
    removeGroupMutation.mutate(
      { siteId: sitio.id, groupId },
      {
        onSuccess: () =>
          setFeedbackSuccess("Grupo removido del sitio correctamente."),
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleAddUser = (values: AddSitePersonMemberFormValues) => {
    if (!sitio) return;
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
    if (!sitio) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);
    updateUserRoleMutation.mutate(
      { siteId: sitio.id, username, role },
      {
        onSuccess: () =>
          setFeedbackSuccess("Rol del usuario actualizado correctamente."),
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const handleRemoveUser = (username: string) => {
    if (!sitio) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);
    removeUserMutation.mutate(
      { siteId: sitio.id, username },
      {
        onSuccess: () =>
          setFeedbackSuccess("Usuario removido del sitio correctamente."),
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <Dialog
      open={Boolean(sitio)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isBusy) {
          setFeedbackError(null);
          setFeedbackSuccess(null);
          groupForm.reset({ groupId: "", role: "SiteCollaborator" });
          userForm.reset({ username: "", role: "SiteCollaborator" });
          onClose();
        }
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Miembros del sitio: {sitio?.title}</DialogTitle>
          <DialogDescription>
            Asigna permisos a grupos organizacionales (recomendado) o a usuarios
            específicos sobre <code>{sitio?.id}</code>.
          </DialogDescription>
        </DialogHeader>

        {feedbackError && <ErrorAlert message={feedbackError} />}
        {feedbackSuccess && (
          <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
            {feedbackSuccess}
          </div>
        )}

        {detalleQuery.isLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Cargando miembros del sitio...
          </div>
        ) : detalleQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(detalleQuery.error)} />
        ) : (
          <Tabs defaultValue="grupos" className="space-y-4">
            <TabsList>
              <TabsTrigger value="grupos">
                <Users className="size-4" />
                Grupos ({groupMembers.length})
              </TabsTrigger>
              <TabsTrigger value="usuarios">
                <User className="size-4" />
                Usuarios directos ({personMembers.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="grupos" className="space-y-4">
              <form
                onSubmit={groupForm.handleSubmit(handleAddGroup)}
                className="space-y-1.5 rounded-lg border bg-muted/30 p-3"
                noValidate
              >
                <div className="grid gap-2 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-6">
                    <Controller
                      control={groupForm.control}
                      name="groupId"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy || availableGroups.length === 0}
                        >
                          <SelectTrigger className="w-full min-w-0">
                            <SelectValue
                              placeholder={
                                availableGroups.length === 0
                                  ? "No hay más grupos disponibles"
                                  : "Seleccionar grupo..."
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

                  <div className="md:col-span-4">
                    <Controller
                      control={groupForm.control}
                      name="role"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy}
                        >
                          <SelectTrigger className="w-full min-w-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SITE_ROLE_OPTIONS.map((role) => (
                              <SelectItem key={role} value={role}>
                                {SITE_ROLE_LABELS[role]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isBusy || availableGroups.length === 0}
                    >
                      <Plus className="mr-1.5 size-4" />
                      Agregar
                    </Button>
                  </div>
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
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No hay grupos asignados a este sitio todavía.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Grupo</TableHead>
                      <TableHead>ID en Alfresco</TableHead>
                      <TableHead>Rol en el sitio</TableHead>
                      <TableHead className="w-16 text-right">Quitar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groupMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="whitespace-normal break-words font-medium">
                          {member.displayName}
                        </TableCell>
                        <TableCell className="whitespace-normal break-all">
                          <code className="text-xs text-muted-foreground">
                            {member.id}
                          </code>
                        </TableCell>
                        <TableCell>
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
                            <SelectTrigger className="h-8 w-full min-w-[230px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {SITE_ROLE_OPTIONS.map((role) => (
                                <SelectItem key={role} value={role}>
                                  {SITE_ROLE_LABELS[role]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleRemoveGroup(member.id)}
                            disabled={isBusy}
                            aria-label={`Quitar grupo ${member.displayName}`}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            <TabsContent value="usuarios" className="space-y-4">
              <form
                onSubmit={userForm.handleSubmit(handleAddUser)}
                className="space-y-1.5 rounded-lg border bg-muted/30 p-3"
                noValidate
              >
                <div className="grid gap-2 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-6">
                    <Controller
                      control={userForm.control}
                      name="username"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy || availableUsers.length === 0}
                        >
                          <SelectTrigger className="w-full min-w-0">
                            <SelectValue
                              placeholder={
                                availableUsers.length === 0
                                  ? "No hay más usuarios disponibles"
                                  : "Seleccionar usuario..."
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

                  <div className="md:col-span-4">
                    <Controller
                      control={userForm.control}
                      name="role"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy}
                        >
                          <SelectTrigger className="w-full min-w-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SITE_ROLE_OPTIONS.map((role) => (
                              <SelectItem key={role} value={role}>
                                {SITE_ROLE_LABELS[role]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isBusy || availableUsers.length === 0}
                    >
                      <Plus className="mr-1.5 size-4" />
                      Agregar
                    </Button>
                  </div>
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
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No hay usuarios directos asignados a este sitio.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuario</TableHead>
                      <TableHead>Correo</TableHead>
                      <TableHead>Rol en el sitio</TableHead>
                      <TableHead className="w-16 text-right">Quitar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {personMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="whitespace-normal break-words">
                          <div className="font-medium">{member.displayName}</div>
                          <div className="text-xs text-muted-foreground">
                            @{member.id}
                            {member.enabled === false && (
                              <Badge
                                variant="outline"
                                className="ml-2 text-[10px]"
                              >
                                Deshabilitado
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal break-all text-sm text-muted-foreground">
                          {member.email ?? "—"}
                        </TableCell>
                        <TableCell>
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
                            <SelectTrigger className="h-8 w-full min-w-[230px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {SITE_ROLE_OPTIONS.map((role) => (
                                <SelectItem key={role} value={role}>
                                  {SITE_ROLE_LABELS[role]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleRemoveUser(member.id)}
                            disabled={isBusy}
                            aria-label={`Quitar usuario ${member.id}`}
                          >
                            <Trash2 className="size-4" />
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
      </DialogContent>
    </Dialog>
  );
}
