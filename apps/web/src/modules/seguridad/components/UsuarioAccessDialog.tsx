import { Loader2, Shield, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorAlert } from "@/components/common";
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
  useSyncUsuarioGruposMutation,
  useSyncUsuarioRolesMutation,
  useUsuarioDetalleQuery,
} from "../hooks/useSeguridad";
import type {
  SeguridadGrupo,
  SeguridadRol,
  SeguridadUsuario,
} from "../types/seguridad.types";
import { flattenGrupos } from "../utils/grupos.util";

interface UsuarioAccessDialogProps {
  usuario: SeguridadUsuario | null;
  availableRoles: SeguridadRol[];
  availableGrupos: SeguridadGrupo[];
  onClose: () => void;
}

export function UsuarioAccessDialog({
  usuario,
  availableRoles,
  availableGrupos,
  onClose,
}: UsuarioAccessDialogProps) {
  const detailQuery = useUsuarioDetalleQuery(usuario?.id ?? null);
  const syncRolesMutation = useSyncUsuarioRolesMutation();
  const syncGruposMutation = useSyncUsuarioGruposMutation();

  const [draftRoles, setDraftRoles] = useState<string[] | null>(null);
  const [draftGroupIds, setDraftGroupIds] = useState<string[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const flatGrupos = useMemo(
    () => flattenGrupos(availableGrupos),
    [availableGrupos],
  );

  const serverRoles = useMemo(
    () => detailQuery.data?.roles.map((r) => r.name) ?? [],
    [detailQuery.data?.roles],
  );
  const serverGroupIds = useMemo(
    () => detailQuery.data?.groups.map((g) => g.id) ?? [],
    [detailQuery.data?.groups],
  );

  const selectedRoles = draftRoles ?? serverRoles;
  const selectedGroupIds = draftGroupIds ?? serverGroupIds;

  const handleClose = () => {
    setDraftRoles(null);
    setDraftGroupIds(null);
    setErrorMessage(null);
    setSavedNotice(null);
    onClose();
  };

  const toggleRole = (roleName: string) => {
    setSavedNotice(null);
    const current = draftRoles ?? serverRoles;
    setDraftRoles(
      current.includes(roleName)
        ? current.filter((item) => item !== roleName)
        : [...current, roleName],
    );
  };

  const toggleGroup = (groupId: string) => {
    setSavedNotice(null);
    const current = draftGroupIds ?? serverGroupIds;
    setDraftGroupIds(
      current.includes(groupId)
        ? current.filter((item) => item !== groupId)
        : [...current, groupId],
    );
  };

  const isSaving = syncRolesMutation.isPending || syncGruposMutation.isPending;

  const handleSaveAll = async () => {
    if (!usuario) return;
    setErrorMessage(null);
    setSavedNotice(null);

    try {
      await syncRolesMutation.mutateAsync({
        id: usuario.id,
        roles: selectedRoles,
      });
      await syncGruposMutation.mutateAsync({
        id: usuario.id,
        groupIds: selectedGroupIds,
      });
      setDraftRoles(null);
      setDraftGroupIds(null);
      setSavedNotice("Roles y grupos actualizados correctamente.");
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    }
  };

  const inheritedRoles = useMemo(() => {
    if (!detailQuery.data) return [];
    const directSet = new Set(detailQuery.data.roles.map((r) => r.name));
    return detailQuery.data.effectiveRoles.filter((r) => !directSet.has(r.name));
  }, [detailQuery.data]);

  return (
    <Dialog
      open={Boolean(usuario)}
      onOpenChange={(open) => !open && handleClose()}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Roles y grupos del usuario</DialogTitle>
          <DialogDescription>
            Gestiona los permisos de{" "}
            <span className="font-medium text-foreground">
              {usuario?.fullName}
            </span>{" "}
            (<span className="font-mono">{usuario?.username}</span>).
          </DialogDescription>
        </DialogHeader>

        {errorMessage && <ErrorAlert message={errorMessage} />}
        {detailQuery.isError && (
          <ErrorAlert message={getApiErrorMessage(detailQuery.error)} />
        )}
        {savedNotice && (
          <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
            {savedNotice}
          </div>
        )}

        {detailQuery.isLoading ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" />
            Cargando asignaciones desde Keycloak...
          </div>
        ) : (
          <Tabs defaultValue="roles" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="roles">
                <Shield className="size-4" />
                Roles ({selectedRoles.length})
              </TabsTrigger>
              <TabsTrigger value="grupos">
                <Users className="size-4" />
                Grupos ({selectedGroupIds.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="roles" className="space-y-3 pt-2">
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
                        checked={selectedRoles.includes(role.name)}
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

              {inheritedRoles.length > 0 && (
                <div className="space-y-1.5 rounded-md border bg-muted/30 p-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Roles heredados vía grupos o roles compuestos
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {inheritedRoles.map((role) => (
                      <Badge
                        key={role.id}
                        variant="secondary"
                        className="font-mono text-xs"
                      >
                        {role.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="grupos" className="pt-2">
              <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border p-3">
                {flatGrupos.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No hay grupos creados en Keycloak.
                  </p>
                ) : (
                  flatGrupos.map((item) => (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-sm p-1 hover:bg-muted/50"
                      style={{ paddingLeft: `${item.depth * 14 + 4}px` }}
                    >
                      <Checkbox
                        checked={selectedGroupIds.includes(item.id)}
                        onCheckedChange={() => toggleGroup(item.id)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {item.name}
                        </span>
                        <span className="block truncate font-mono text-xs text-muted-foreground">
                          {item.path}
                        </span>
                      </span>
                    </label>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cerrar
          </Button>
          <Button
            type="button"
            disabled={isSaving || detailQuery.isLoading}
            onClick={() => void handleSaveAll()}
          >
            {isSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
            Guardar asignaciones
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
