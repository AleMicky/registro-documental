import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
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
  type UpdateUsuarioFormValues,
  updateUsuarioSchema,
} from "../schemas/seguridad.schema";
import type {
  SeguridadUsuario,
  UpdateUsuarioPayload,
} from "../types/seguridad.types";

interface EditUsuarioDialogProps {
  usuario: SeguridadUsuario | null;
  isSelf: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (id: string, payload: UpdateUsuarioPayload) => void;
}

export function EditUsuarioDialog({
  usuario,
  isSelf,
  isSubmitting,
  onClose,
  onSubmit,
}: EditUsuarioDialogProps) {
  const form = useForm<UpdateUsuarioFormValues>({
    resolver: zodResolver(updateUsuarioSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      enabled: true,
    },
  });

  useEffect(() => {
    if (usuario) {
      form.reset({
        firstName: usuario.firstName,
        lastName: usuario.lastName,
        email: usuario.email,
        enabled: usuario.enabled,
      });
    }
  }, [usuario, form]);

  const handleSubmit = (values: UpdateUsuarioFormValues) => {
    if (!usuario) return;
    onSubmit(usuario.id, {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      enabled: isSelf ? usuario.enabled : values.enabled,
    });
  };

  return (
    <Dialog open={Boolean(usuario)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar usuario</DialogTitle>
          <DialogDescription>
            Actualiza los datos de perfil de{" "}
            <span className="font-mono font-medium">{usuario?.username}</span> en
            Keycloak.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Nombre(s)"
              htmlFor="edit-user-firstName"
              error={form.formState.errors.firstName?.message}
            >
              <Input
                id="edit-user-firstName"
                {...form.register("firstName")}
              />
            </FormField>

            <FormField
              label="Apellido(s)"
              htmlFor="edit-user-lastName"
              error={form.formState.errors.lastName?.message}
            >
              <Input
                id="edit-user-lastName"
                {...form.register("lastName")}
              />
            </FormField>
          </div>

          <FormField
            label="Correo electrónico"
            htmlFor="edit-user-email"
            error={form.formState.errors.email?.message}
          >
            <Input
              id="edit-user-email"
              type="email"
              {...form.register("email")}
            />
          </FormField>

          <Controller
            control={form.control}
            name="enabled"
            render={({ field }) => (
              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <Label htmlFor="edit-user-enabled" className="text-sm">
                    Cuenta habilitada
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {isSelf
                      ? "No puedes deshabilitar tu propia cuenta."
                      : "Los usuarios deshabilitados no podrán iniciar sesión."}
                  </p>
                </div>
                <Switch
                  id="edit-user-enabled"
                  checked={field.value}
                  disabled={isSelf}
                  onCheckedChange={field.onChange}
                />
              </div>
            )}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Guardar cambios
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
