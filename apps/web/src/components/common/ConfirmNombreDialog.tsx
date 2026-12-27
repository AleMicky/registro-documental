import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import { FormField } from "./FormField";

interface ConfirmNombreDialogProps {
  open: boolean;
  title: string;
  description: string;
  /** Texto que se debe escribir para habilitar la acción. */
  nombre: string;
  confirmLabel: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmNombreDialog({
  open,
  title,
  description,
  nombre,
  confirmLabel,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmNombreDialogProps) {
  const schema = useMemo(
    () =>
      z.object({
        nombre: z
          .string()
          .refine((v) => v.trim() === nombre.trim(), "El nombre no coincide"),
      }),
    [nombre],
  );
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: { nombre: "" },
  });

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isLoading) onCancel();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form
          className="min-w-0 space-y-4"
          onSubmit={handleSubmit(() => onConfirm())}
        >
          <FormField
            label={`Escriba "${nombre}" para confirmar`}
            htmlFor="confirmar-nombre"
            error={errors.nombre?.message}
          >
            <Input
              id="confirmar-nombre"
              autoComplete="off"
              {...register("nombre")}
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!isValid || isLoading}
            >
              {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
