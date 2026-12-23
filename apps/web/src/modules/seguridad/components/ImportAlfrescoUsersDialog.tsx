import { Download, Loader2, RefreshCw } from "lucide-react";
import { Controller } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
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
import { type ImportAlfrescoUsersDialogProps } from "@/modules/seguridad/components/import-alfresco-users-dialog/ImportAlfrescoUsersDialog.shared";
import { useImportAlfrescoUsersDialogModel } from "@/modules/seguridad/hooks/import-alfresco-users-dialog/useImportAlfrescoUsersDialogModel";
import { ImportAlfrescoUsersDialogSection } from "@/modules/seguridad/components/import-alfresco-users-dialog/ImportAlfrescoUsersDialogSection";
import { ImportAlfrescoUsersDialogSection2 } from "@/modules/seguridad/components/import-alfresco-users-dialog/ImportAlfrescoUsersDialogSection2";

export function ImportAlfrescoUsersDialog({
  open,
  availableRoles,
  onOpenChange,
  onImported,
}: ImportAlfrescoUsersDialogProps) {
  const m0 = useImportAlfrescoUsersDialogModel({
    open,
    availableRoles,
    onOpenChange,
    onImported,
  });
  const {
    search,
    setSearch,
    showAllUsers,
    setShowAllUsers,
    importResult,
    setImportResult,
    submitError,
    previewQuery,
    importMutation,
    form,
    selectedUsernames,
    selectableUsernames,
    handleOpenChange,
    filteredUsers,
    handleSubmit,
    summary,
  } = m0;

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
          <ImportAlfrescoUsersDialogSection2
            importResult={importResult}
            setImportResult={setImportResult}
            previewQuery={previewQuery}
            handleOpenChange={handleOpenChange}
          />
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

            <ImportAlfrescoUsersDialogSection
              search={search}
              setSearch={setSearch}
              showAllUsers={showAllUsers}
              setShowAllUsers={setShowAllUsers}
              selectableUsernames={selectableUsernames}
              form={form}
              selectedUsernames={selectedUsernames}
              filteredUsers={filteredUsers}
              summary={summary}
            />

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
                      <Label htmlFor="import-alfresco-temp" className="text-xs">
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
