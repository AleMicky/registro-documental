import { Loader2, Plus, Trash2, User, Users } from "lucide-react";
import { useMemo, useState } from "react";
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
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [selectedGroupRole, setSelectedGroupRole] =
    useState<AlfrescoSiteRole>("SiteCollaborator");
  const [selectedUsername, setSelectedUsername] = useState("");
  const [selectedUserRole, setSelectedUserRole] =
    useState<AlfrescoSiteRole>("SiteCollaborator");
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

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

  const handleAddGroup = () => {
    if (!sitio || !selectedGroupId) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);
    addGroupMutation.mutate(
      { siteId: sitio.id, groupId: selectedGroupId, role: selectedGroupRole },
      {
        onSuccess: () => {
          setSelectedGroupId("");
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

  const handleAddUser = () => {
    if (!sitio || !selectedUsername) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);
    addUserMutation.mutate(
      { siteId: sitio.id, username: selectedUsername, role: selectedUserRole },
      {
        onSuccess: () => {
          setSelectedUsername("");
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
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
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
              <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center">
                <Select
                  value={selectedGroupId}
                  onValueChange={setSelectedGroupId}
                  disabled={isBusy || availableGroups.length === 0}
                >
                  <SelectTrigger className="flex-1">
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

                <Select
                  value={selectedGroupRole}
                  onValueChange={(v) =>
                    setSelectedGroupRole(v as AlfrescoSiteRole)
                  }
                  disabled={isBusy}
                >
                  <SelectTrigger className="sm:w-64">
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

                <Button
                  type="button"
                  onClick={handleAddGroup}
                  disabled={!selectedGroupId || isBusy}
                >
                  <Plus className="mr-1.5 size-4" />
                  Agregar
                </Button>
              </div>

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
                        <TableCell className="font-medium">
                          {member.displayName}
                        </TableCell>
                        <TableCell>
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
                            <SelectTrigger className="h-8 w-60">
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
              <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center">
                <Select
                  value={selectedUsername}
                  onValueChange={setSelectedUsername}
                  disabled={isBusy || availableUsers.length === 0}
                >
                  <SelectTrigger className="flex-1">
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

                <Select
                  value={selectedUserRole}
                  onValueChange={(v) =>
                    setSelectedUserRole(v as AlfrescoSiteRole)
                  }
                  disabled={isBusy}
                >
                  <SelectTrigger className="sm:w-64">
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

                <Button
                  type="button"
                  onClick={handleAddUser}
                  disabled={!selectedUsername || isBusy}
                >
                  <Plus className="mr-1.5 size-4" />
                  Agregar
                </Button>
              </div>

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
                        <TableCell>
                          <div className="font-medium">{member.displayName}</div>
                          <div className="text-xs text-muted-foreground">
                            @{member.id}
                            {member.enabled === false && (
                              <Badge variant="outline" className="ml-2 text-[10px]">
                                Deshabilitado
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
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
                            <SelectTrigger className="h-8 w-60">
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
