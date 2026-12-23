import { Controller } from "react-hook-form";
import { SearchInput } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useImportAlfrescoUsersDialogModel } from "@/modules/seguridad/hooks/import-alfresco-users-dialog/useImportAlfrescoUsersDialogModel";

interface ImportAlfrescoUsersDialogSectionProps {
  search: ReturnType<typeof useImportAlfrescoUsersDialogModel>["search"];
  setSearch: ReturnType<typeof useImportAlfrescoUsersDialogModel>["setSearch"];
  showAllUsers: ReturnType<
    typeof useImportAlfrescoUsersDialogModel
  >["showAllUsers"];
  setShowAllUsers: ReturnType<
    typeof useImportAlfrescoUsersDialogModel
  >["setShowAllUsers"];
  selectableUsernames: ReturnType<
    typeof useImportAlfrescoUsersDialogModel
  >["selectableUsernames"];
  form: ReturnType<typeof useImportAlfrescoUsersDialogModel>["form"];
  selectedUsernames: ReturnType<
    typeof useImportAlfrescoUsersDialogModel
  >["selectedUsernames"];
  filteredUsers: ReturnType<
    typeof useImportAlfrescoUsersDialogModel
  >["filteredUsers"];
  summary: ReturnType<typeof useImportAlfrescoUsersDialogModel>["summary"];
}

export function ImportAlfrescoUsersDialogSection({
  search,
  setSearch,
  showAllUsers,
  setShowAllUsers,
  selectableUsernames,
  form,
  selectedUsernames,
  filteredUsers,
  summary,
}: ImportAlfrescoUsersDialogSectionProps) {
  return (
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
              onCheckedChange={(checked) => setShowAllUsers(Boolean(checked))}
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
                            checked={field.value.includes(user.username)}
                            disabled={disabledSelection}
                            onCheckedChange={() => toggleUser(user.username)}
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
                            <Badge variant="secondary" className="text-[10px]">
                              Deshabilitado
                            </Badge>
                          )}
                          {user.isSystem ? (
                            <Badge variant="outline" className="text-[10px]">
                              Sistema
                            </Badge>
                          ) : user.existsInKeycloak ? (
                            <Badge variant="secondary" className="text-[10px]">
                              Ya en Keycloak
                            </Badge>
                          ) : (
                            <Badge variant="default" className="text-[10px]">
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
  );
}
