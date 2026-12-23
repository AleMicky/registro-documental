import type { UseFormReturn } from "react-hook-form";
import type { SeguridadRol } from "@/modules/seguridad/types/roles.types";
import type { FlatGrupoItem } from "@/modules/seguridad/utils/grupos.util";
import { Controller } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface CreateUsuarioDialogSectionProps {
  form: UseFormReturn<
    {
      username: string;
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      temporaryPassword: boolean;
      enabled: boolean;
      syncAlfresco: boolean;
      roles: string[];
      groupIds: string[];
    },
    any,
    {
      username: string;
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      temporaryPassword: boolean;
      enabled: boolean;
      syncAlfresco: boolean;
      roles: string[];
      groupIds: string[];
    }
  >;
  availableRoles: SeguridadRol[];
  flatGrupos: FlatGrupoItem[];
}

export function CreateUsuarioDialogSection({
  form,
  availableRoles,
  flatGrupos,
}: CreateUsuarioDialogSectionProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Controller
        control={form.control}
        name="roles"
        render={({ field, fieldState }) => {
          const toggleRole = (roleName: string) => {
            const next = field.value.includes(roleName)
              ? field.value.filter((item) => item !== roleName)
              : [...field.value, roleName];
            field.onChange(next);
          };

          return (
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Roles iniciales ({field.value.length})
              </Label>
              <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-2.5">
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

      <Controller
        control={form.control}
        name="groupIds"
        render={({ field, fieldState }) => {
          const toggleGroup = (groupId: string) => {
            const next = field.value.includes(groupId)
              ? field.value.filter((item) => item !== groupId)
              : [...field.value, groupId];
            field.onChange(next);
          };

          return (
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Grupos iniciales ({field.value.length})
              </Label>
              <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-2.5">
                {flatGrupos.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No hay grupos creados.
                  </p>
                ) : (
                  flatGrupos.map((item) => (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                      style={{ paddingLeft: `${item.depth * 12}px` }}
                    >
                      <Checkbox
                        checked={field.value.includes(item.id)}
                        onCheckedChange={() => toggleGroup(item.id)}
                      />
                      <span className="truncate text-xs font-medium">
                        {item.name}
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
    </div>
  );
}
