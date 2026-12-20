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
  type ResetPasswordFormValues,
  resetPasswordSchema,
} from "../schemas/seguridad.schema";
import type {
  ResetPasswordPayload,
  SeguridadUsuario,
} from "../types/seguridad.types";

interface ResetPasswordDialogProps {
  usuario: SeguridadUsuario | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (id: string, payload: ResetPasswordPayload) => void;
}

export function ResetPasswordDialog({
  usuario,
  isSubmitting,
  onClose,
  onSubmit,
}: ResetPasswordDialogProps) {
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
      temporary: false,
    },
  });

  useEffect(() => {
    if (usuario) {
      form.reset({
        password: "",
        confirmPassword: "",
        temporary: false,
      });
    }
  }, [usuario, form]);

  const handleSubmit = (values: ResetPasswordFormValues) => {
    if (!usuario) return;
    onSubmit(usuario.id, {
      password: values.password,
      temporary: values.temporary,
    });
  };

  return (
    <Dialog open={Boolean(usuario)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Restablecer contraseña</DialogTitle>
          <DialogDescription>
            Define una nueva contraseña para{" "}
            <span className="font-mono font-medium">{usuario?.username}</span>.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Nueva contraseña"
            htmlFor="reset-password-value"
            required
            error={form.formState.errors.password?.message}
          >
            <Input
              id="reset-password-value"
              type="password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              {...form.register("password")}
            />
          </FormField>

          <FormField
            label="Confirmar contraseña"
            htmlFor="reset-password-confirm"
            required
            error={form.formState.errors.confirmPassword?.message}
          >
            <Input
              id="reset-password-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repite la contraseña"
              {...form.register("confirmPassword")}
            />
          </FormField>

          <Controller
            control={form.control}
            name="temporary"
            render={({ field }) => (
              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <Label htmlFor="reset-password-temp" className="text-sm">
                    Contraseña temporal
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Si se activa, Keycloak pedirá cambiarla al iniciar sesión.
                  </p>
                </div>
                <Switch
                  id="reset-password-temp"
                  checked={field.value}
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
              Actualizar contraseña
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
