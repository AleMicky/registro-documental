import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField, SearchInput } from "@/components/common";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import {
  useAlfrescoImportPreviewQuery,
  useImportarUsuariosAlfrescoMutation,
} from "../hooks/useAlfrescoSync";
import {
  type ImportAlfrescoUsersFormValues,
  importAlfrescoUsersSchema,
} from "../schemas/alfresco-sync.schema";
import type { ImportAlfrescoUsersResult } from "../types/alfresco-sync.types";
import type { SeguridadRol } from "../types/roles.types";

interface ImportAlfrescoUsersDialogProps {
  open: boolean;
  availableRoles: SeguridadRol[];
  onOpenChange: (open: boolean) => void;
  onImported?: (result: ImportAlfrescoUsersResult) => void;
}

const DEFAULT_VALUES: ImportAlfrescoUsersFormValues = {
  usernames: [],
  defaultPassword: "",
  temporaryPassword: true,
  syncGroups: true,
  roles: [],
};

export function ImportAlfrescoUsersDialog({
  open,
  availableRoles,
  onOpenChange,
  onImported,
}: ImportAlfrescoUsersDialogProps) {
  const [search, setSearch] = useState("");
  const [showAllUsers, setShowAllUsers] = useState(false);
  const [importResult, setImportResult] =
    useState<ImportAlfrescoUsersResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const previewQuery = useAlfrescoImportPreviewQuery(open);
  const importMutation = useImportarUsuariosAlfrescoMutation();

  const form = useForm<ImportAlfrescoUsersFormValues>({
    resolver: zodResolver(importAlfrescoUsersSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const selectedUsernames = useWatch({
    control: form.control,
    name: "usernames",
  });

  const pendingEnabledUsernames = useMemo(() => {
    const users = previewQuery.data?.users ?? [];
    return users
      .filter((u) => !u.isSystem && !u.existsInKeycloak && u.enabled)
      .map((u) => u.username);
  }, [previewQuery.data?.users]);

  const selectableUsernames = useMemo(() => {
    const users = previewQuery.data?.users ?? [];
    return users
      .filter((u) => !u.isSystem && !u.existsInKeycloak)
      .map((u) => u.username);
  }, [previewQuery.data?.users]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      form.reset(DEFAULT_VALUES);
      setSearch("");
      setShowAllUsers(false);
      setImportResult(null);
      setSubmitError(null);
    }
    onOpenChange(nextOpen);
  };

  useEffect(() => {
    if (open && previewQuery.data && !importResult) {
      form.setValue("usernames", pendingEnabledUsernames, {
        shouldValidate: false,
      });
    }
  }, [open, previewQuery.data, pendingEnabledUsernames, importResult, form]);

  const filteredUsers = useMemo(() => {
    const users = previewQuery.data?.users ?? [];
    const term = search.trim().toLowerCase();

    return users.filter((u) => {
      if (!showAllUsers && (u.isSystem || u.existsInKeycloak)) {
        return false;
      }
      if (!term) return true;
      return (
        u.username.toLowerCase().includes(term) ||
        u.fullName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term)
      );
    });
  }, [previewQuery.data?.users, search, showAllUsers]);

  const handleSubmit = (values: ImportAlfrescoUsersFormValues) => {
    setSubmitError(null);
    importMutation.mutate(
      {
        usernames: values.usernames,
        defaultPassword: values.defaultPassword,
        temporaryPassword: values.temporaryPassword,
        syncGroups: values.syncGroups,
        roles: values.roles.length > 0 ? values.roles : undefined,
        includeDisabled: true,
      },
      {
        onSuccess: (result) => {
          setImportResult(result);
          onImported?.(result);
        },
        onError: (error) => {
          setSubmitError(getApiErrorMessage(error));
        },
      },
    );
  };

  const summary = previewQuery.data?.summary;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Importar usuarios desde Alfresco</DialogTitle>
          <DialogDescription>
            Detecta cuentas existentes en Alfresco que todavía no están
            registradas en Keycloak y las importa con sus grupos
            organizacionales.
          </DialogDescription>
        </DialogHeader>

        {submitError && <ErrorAlert message={submitError} />}
        {previewQuery.isError && (
          <ErrorAlert message={getApiErrorMessage(previewQuery.error)} />
        )}

        {importResult ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-md border p-3 text-center">
                <p className="text-xs text-muted-foreground">Importados</p>
                <p className="text-xl font-semibold text-emerald-600 dark:text-emerald-400">
                  {importResult.importedCount}
                </p>
              </div>
              <div className="rounded-md border p-3 text-center">
                <p className="text-xs text-muted-foreground">Omitidos</p>
                <p className="text-xl font-semibold">
                  {importResult.skippedCount}
                </p>
              </div>
              <div className="rounded-md border p-3 text-center">
                <p className="text-xs text-muted-foreground">Con error</p>
                <p className="text-xl font-semibold text-destructive">
                  {importResult.failedCount}
                </p>
              </div>
              <div className="rounded-md border p-3 text-center">
                <p className="text-xs text-muted-foreground">Grupos creados</p>
                <p className="text-xl font-semibold">
                  {importResult.groupsCreatedCount}
                </p>
              </div>
            </div>

            <div className="max-h-64 divide-y overflow-y-auto rounded-md border">
              {importResult.items.map((item) => (
                <div
                  key={item.username}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {item.status === "imported" ? (
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    ) : item.status === "failed" ? (
                      <XCircle className="size-4 shrink-0 text-destructive" />
                    ) : (
                      <CheckCircle2 className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-medium">
                        {item.username}
                      </p>
                      {item.reason && (
                        <p className="truncate text-xs text-muted-foreground">
                          {item.reason}
                        </p>
                      )}
                      {item.groupsAssigned &&
                        item.groupsAssigned.length > 0 && (
                          <p className="truncate text-xs text-muted-foreground">
                            Grupos: {item.groupsAssigned.join(", ")}
                          </p>
                        )}
                    </div>
                  </div>
                  <Badge
                    variant={
                      item.status === "imported"
                        ? "default"
                        : item.status === "failed"
                          ? "destructive"
                          : "secondary"
                    }
                    className="text-[10px]"
                  >
                    {item.status === "imported"
                      ? "Importado"
                      : item.status === "failed"
                        ? "Error"
                        : "Omitido"}
                  </Badge>
                </div>
              ))}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setImportResult(null);
                  void previewQuery.refetch();
                }}
              >
                Importar más
              </Button>
              <Button type="button" onClick={() => handleOpenChange(false)}>
                Cerrar
              </Button>
            </DialogFooter>
          </div>
        ) : previewQuery.isLoading ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" />
            Consultando usuarios de Alfresco y comparando con Keycloak...
          </div>
        ) : (
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
            noValidate
          >
            {summary && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    Total Alfresco: {summary.totalAlfresco}
                  </Badge>
                  <Badge variant="default">
                    Pendientes: {summary.pendingImport}
                  </Badge>
                  <Badge variant="secondary">
                    Ya en Keycloak: {summary.alreadyInKeycloak}
                  </Badge>
                  {summary.systemExcluded > 0 && (
                    <Badge variant="outline">
                      Sistema: {summary.systemExcluded}
                    </Badge>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => void previewQuery.refetch()}
                  disabled={previewQuery.isFetching}
                >
                  <RefreshCw
                    className={`mr-1.5 size-3.5 ${
                      previewQuery.isFetching ? "animate-spin" : ""
                    }`}
                  />
                  Actualizar
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Filtrar usuarios de Alfresco..."
                  className="sm:max-w-xs"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                    <Checkbox
                      checked={showAllUsers}
                      onCheckedChange={(checked) =>
                        setShowAllUsers(Boolean(checked))
                      }
                    />
                    Mostrar existentes y sistema
                  </label>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      disabled={selectableUsernames.length === 0}
                      onClick={() =>
                        form.setValue("usernames", selectableUsernames, {
                          shouldValidate: true,
                        })
                      }
                    >
                      Todos pendientes ({selectableUsernames.length})
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs"
                      disabled={selectedUsernames.length === 0}
                      onClick={() =>
                        form.setValue("usernames", [], { shouldValidate: true })
                      }
                    >
                      Limpiar
                    </Button>
                  </div>
                </div>
              </div>

              <Controller
                control={form.control}
                name="usernames"
                render={({ field, fieldState }) => {
                  const toggleUser = (username: string) => {
                    const next = field.value.includes(username)
                      ? field.value.filter((item) => item !== username)
                      : [...field.value, username];
                    field.onChange(next);
                  };

                  return (
                    <div className="space-y-1.5">
                      <div className="max-h-52 divide-y overflow-y-auto rounded-md border">
                        {filteredUsers.length === 0 ? (
                          <p className="p-4 text-center text-xs text-muted-foreground">
                            {summary?.pendingImport === 0 && !showAllUsers
                              ? "Todos los usuarios de Alfresco ya existen en Keycloak."
                              : "No se encontraron usuarios con el filtro aplicado."}
                          </p>
                        ) : (
                          filteredUsers.map((user) => {
                            const disabledSelection =
                              user.existsInKeycloak || user.isSystem;
                            return (
                              <label
                                key={user.username}
                                className={`flex items-center justify-between gap-2 px-3 py-2 text-sm ${
                                  disabledSelection
                                    ? "opacity-60"
                                    : "cursor-pointer hover:bg-muted/50"
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <Checkbox
                                    checked={field.value.includes(
                                      user.username,
                                    )}
                                    disabled={disabledSelection}
                                    onCheckedChange={() =>
                                      toggleUser(user.username)
                                    }
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-medium">
                                      {user.fullName}{" "}
                                      <span className="font-mono text-muted-foreground">
                                        ({user.username})
                                      </span>
                                    </p>
                                    {user.email && (
                                      <p className="truncate text-[11px] text-muted-foreground">
                                        {user.email}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  {!user.enabled && (
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px]"
                                    >
                                      Deshabilitado
                                    </Badge>
                                  )}
                                  {user.isSystem ? (
                                    <Badge
                                      variant="outline"
                                      className="text-[10px]"
                                    >
                                      Sistema
                                    </Badge>
                                  ) : user.existsInKeycloak ? (
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px]"
                                    >
                                      Ya en Keycloak
                                    </Badge>
                                  ) : (
                                    <Badge
                                      variant="default"
                                      className="text-[10px]"
                                    >
                                      Pendiente
                                    </Badge>
                                  )}
                                </div>
                              </label>
                            );
                          })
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Contraseña inicial en Keycloak"
                htmlFor="import-alfresco-password"
                required
                hint="Mínimo 8 caracteres. Se asignará a las cuentas importadas."
                error={form.formState.errors.defaultPassword?.message}
              >
                <Input
                  id="import-alfresco-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  {...form.register("defaultPassword")}
                />
              </FormField>

              <div className="flex flex-col justify-center gap-3 rounded-md border p-3">
                <Controller
                  control={form.control}
                  name="temporaryPassword"
                  render={({ field }) => (
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="import-alfresco-temp"
                        className="text-xs"
                      >
                        Exigir cambio de contraseña al ingresar
                      </Label>
                      <Switch
                        id="import-alfresco-temp"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )}
                />

                <Controller
                  control={form.control}
                  name="syncGroups"
                  render={({ field }) => (
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="import-alfresco-groups"
                        className="text-xs"
                      >
                        Importar grupos organizacionales de Alfresco
                      </Label>
                      <Switch
                        id="import-alfresco-groups"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )}
                />
              </div>
            </div>

            <Controller
              control={form.control}
              name="roles"
              render={({ field }) => {
                const toggleRole = (roleName: string) => {
                  const next = field.value.includes(roleName)
                    ? field.value.filter((item) => item !== roleName)
                    : [...field.value, roleName];
                  field.onChange(next);
                };

                return (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Roles iniciales de Keycloak ({field.value.length})
                    </Label>
                    <div className="grid max-h-32 gap-2 overflow-y-auto rounded-md border p-2.5 sm:grid-cols-2">
                      {availableRoles.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No hay roles disponibles.
                        </p>
                      ) : (
                        availableRoles.map((role) => (
                          <label
                            key={role.id}
                            className="flex cursor-pointer items-start gap-2 text-sm"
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
                                <span className="block text-[11px] text-muted-foreground">
                                  {role.description}
                                </span>
                              )}
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                );
              }}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={
                  importMutation.isPending || selectedUsernames.length === 0
                }
              >
                {importMutation.isPending ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Download className="mr-2 size-4" />
                )}
                Importar ({selectedUsernames.length})
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
