import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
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
} from "@/modules/seguridad/schemas/usuarios.schema";
import { flattenGrupos } from "@/modules/seguridad/utils/grupos.util";
import {
  type CreateUsuarioDialogProps,
  DEFAULT_VALUES,
} from "@/modules/seguridad/components/create-usuario-dialog/CreateUsuarioDialog.shared";
import { CreateUsuarioDialogSection } from "@/modules/seguridad/components/create-usuario-dialog/CreateUsuarioDialogSection";

export function CreateUsuarioDialog({
  open,
  isSubmitting,
  availableRoles,
  availableGrupos,
  onOpenChange,
  onSubmit,
}: CreateUsuarioDialogProps) {
  const flatGrupos = useMemo(
    () => flattenGrupos(availableGrupos),
    [availableGrupos],
  );

  const form = useForm<CreateUsuarioFormValues>({
    resolver: zodResolver(createUsuarioSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (open) {
      form.reset(DEFAULT_VALUES);
    }
  }, [open, form]);

  const handleSubmit = (values: CreateUsuarioFormValues) => {
    onSubmit({
      username: values.username,
      firstName: values.firstName || undefined,
      lastName: values.lastName || undefined,
      email: values.email || undefined,
      password: values.password,
      temporaryPassword: values.temporaryPassword,
      enabled: values.enabled,
      syncAlfresco: values.syncAlfresco,
      roles: values.roles.length > 0 ? values.roles : undefined,
      groupIds: values.groupIds.length > 0 ? values.groupIds : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nuevo usuario en Keycloak</DialogTitle>
          <DialogDescription>
            Registra una cuenta institucional, asigna su contraseña inicial,
            roles y grupos.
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

          <CreateUsuarioDialogSection
            form={form}
            availableRoles={availableRoles}
            flatGrupos={flatGrupos}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Crear usuario
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
