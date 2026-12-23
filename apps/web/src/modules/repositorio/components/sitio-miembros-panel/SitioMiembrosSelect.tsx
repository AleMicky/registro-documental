import { Info, Loader2, Plus } from "lucide-react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  SITE_ROLE_META,
  SITE_ROLE_OPTIONS,
} from "@/modules/repositorio/components/sitio-miembros-panel/SitioMiembrosPanel.shared";
import { useSitioMiembrosPanelState } from "@/modules/repositorio/hooks/sitio-miembros-panel/useSitioMiembrosPanelState";

interface SitioMiembrosSelectProps {
  userForm: ReturnType<typeof useSitioMiembrosPanelState>["userForm"];
  handleAddUser: ReturnType<typeof useSitioMiembrosPanelState>["handleAddUser"];
  isBusy: ReturnType<typeof useSitioMiembrosPanelState>["isBusy"];
  availableUsers: ReturnType<
    typeof useSitioMiembrosPanelState
  >["availableUsers"];
  addUserMutation: ReturnType<
    typeof useSitioMiembrosPanelState
  >["addUserMutation"];
  watchedUserRole: ReturnType<
    typeof useSitioMiembrosPanelState
  >["watchedUserRole"];
}

export function SitioMiembrosSelect({
  userForm,
  handleAddUser,
  isBusy,
  availableUsers,
  addUserMutation,
  watchedUserRole,
}: SitioMiembrosSelectProps) {
  return (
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
            {SITE_ROLE_META[watchedUserRole]?.short ?? watchedUserRole}:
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
  );
}
