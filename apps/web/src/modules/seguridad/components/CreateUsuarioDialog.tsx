import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { FormField } from "@/components/common";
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
import {
  type CreateUsuarioFormValues,
  createUsuarioSchema,
} from "../schemas/seguridad.schema";
import type {
  CreateUsuarioPayload,
  SeguridadGrupo,
  SeguridadRol,
} from "../types/seguridad.types";
import { flattenGrupos } from "../utils/grupos.util";

interface CreateUsuarioDialogProps {
  open: boolean;
  isSubmitting: boolean;
  availableRoles: SeguridadRol[];
  availableGrupos: SeguridadGrupo[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateUsuarioPayload) => void;
}

export function CreateUsuarioDialog({
  open,
  isSubmitting,
  availableRoles,
  availableGrupos,
  onOpenChange,
  onSubmit,
}: CreateUsuarioDialogProps) {
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);

  const flatGrupos = useMemo(
    () => flattenGrupos(availableGrupos),
    [availableGrupos],
  );

  const form = useForm<CreateUsuarioFormValues>({
    resolver: zodResolver(createUsuarioSchema),
    defaultValues: {
      username: "",
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      temporaryPassword: false,
      enabled: true,
      syncAlfresco: true,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset();
    }
  }, [open, form]);

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelectedRoles([]);
      setSelectedGroupIds([]);
    }
    onOpenChange(nextOpen);
  };

  const toggleRole = (roleName: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleName)
        ? prev.filter((item) => item !== roleName)
        : [...prev, roleName],
    );
  };

  const toggleGroup = (groupId: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(groupId)
        ? prev.filter((item) => item !== groupId)
        : [...prev, groupId],
    );
  };

  const handleSubmit = (values: CreateUsuarioFormValues) => {
    onSubmit({
      username: values.username.trim(),
      firstName: values.firstName.trim() || undefined,
      lastName: values.lastName.trim() || undefined,
      email: values.email.trim() || undefined,
      password: values.password,
      temporaryPassword: values.temporaryPassword,
      enabled: values.enabled,
      syncAlfresco: values.syncAlfresco,
      roles: selectedRoles.length > 0 ? selectedRoles : undefined,
      groupIds: selectedGroupIds.length > 0 ? selectedGroupIds : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nuevo usuario en Keycloak</DialogTitle>
          <DialogDescription>
            Registra una cuenta institucional, asigna su contraseña inicial, roles
            y grupos.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Usuario"
              htmlFor="sec-user-username"
              required
              error={form.formState.errors.username?.message}
            >
              <Input
                id="sec-user-username"
                placeholder="juan.perez"
                autoComplete="off"
                {...form.register("username")}
              />
            </FormField>

            <FormField
              label="Correo electrónico"
              htmlFor="sec-user-email"
              error={form.formState.errors.email?.message}
            >
              <Input
                id="sec-user-email"
                type="email"
                placeholder="juan.perez@endeandina.bo"
                {...form.register("email")}
              />
            </FormField>

            <FormField
              label="Nombre(s)"
              htmlFor="sec-user-firstName"
              error={form.formState.errors.firstName?.message}
            >
              <Input
                id="sec-user-firstName"
                placeholder="Juan"
                {...form.register("firstName")}
              />
            </FormField>

            <FormField
              label="Apellido(s)"
              htmlFor="sec-user-lastName"
              error={form.formState.errors.lastName?.message}
            >
              <Input
                id="sec-user-lastName"
                placeholder="Pérez"
                {...form.register("lastName")}
              />
            </FormField>
          </div>

          <FormField
            label="Contraseña inicial"
            htmlFor="sec-user-password"
            required
            hint="Mínimo 8 caracteres."
            error={form.formState.errors.password?.message}
          >
            <Input
              id="sec-user-password"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              {...form.register("password")}
            />
          </FormField>

          <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-3">
            <Controller
              control={form.control}
              name="enabled"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="sec-user-enabled" className="text-xs">
                    Usuario habilitado
                  </Label>
                  <Switch
                    id="sec-user-enabled"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />

            <Controller
              control={form.control}
              name="temporaryPassword"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="sec-user-temp-pass" className="text-xs">
                    Contraseña temporal
                  </Label>
                  <Switch
                    id="sec-user-temp-pass"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />

            <Controller
              control={form.control}
              name="syncAlfresco"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="sec-user-alfresco" className="text-xs">
                    Aprovisionar en Alfresco
                  </Label>
                  <Switch
                    id="sec-user-alfresco"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Roles iniciales ({selectedRoles.length})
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
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Grupos iniciales ({selectedGroupIds.length})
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
                        checked={selectedGroupIds.includes(item.id)}
                        onCheckedChange={() => toggleGroup(item.id)}
                      />
                      <span className="truncate text-xs font-medium">
                        {item.name}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Crear usuario
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
