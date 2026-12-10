import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type CreateExpedienteFormValues,
  createExpedienteSchema,
  EXPEDIENTE_ESTADO_LABELS,
  EXPEDIENTE_ESTADOS,
} from "../schemas/expediente.schema";

interface CreateExpedienteDialogProps {
  open: boolean;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CreateExpedienteFormValues) => void;
}

export function CreateExpedienteDialog({
  open,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: CreateExpedienteDialogProps) {
  const form = useForm<CreateExpedienteFormValues>({
    resolver: zodResolver(createExpedienteSchema),
    defaultValues: {
      codigo: "",
      titulo: "",
      descripcion: "",
      estado: "BORRADOR",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset();
    }
  }, [open, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo expediente</DialogTitle>
          <DialogDescription>
            Se registrará en PostgreSQL y se creará su carpeta en Alfresco.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="exp-codigo">Código</Label>
            <Input
              id="exp-codigo"
              placeholder="EXP-2026-0001"
              {...form.register("codigo")}
            />
            {form.formState.errors.codigo && (
              <p className="text-xs text-destructive">
                {form.formState.errors.codigo.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-titulo">Título</Label>
            <Input
              id="exp-titulo"
              placeholder="Contratación de servicios..."
              {...form.register("titulo")}
            />
            {form.formState.errors.titulo && (
              <p className="text-xs text-destructive">
                {form.formState.errors.titulo.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-descripcion">Descripción (opcional)</Label>
            <Input
              id="exp-descripcion"
              placeholder="Detalle del expediente"
              {...form.register("descripcion")}
            />
          </div>

          <div className="space-y-2">
            <Label>Estado inicial</Label>
            <Controller
              control={form.control}
              name="estado"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPEDIENTE_ESTADOS.map((estado) => (
                      <SelectItem key={estado} value={estado}>
                        {EXPEDIENTE_ESTADO_LABELS[estado]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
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
              Crear expediente
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
