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
  EXPEDIENTE_ESTADO_LABELS,
  EXPEDIENTE_ESTADOS,
  type UpdateExpedienteFormValues,
  updateExpedienteSchema,
} from "../schemas/expediente.schema";
import type { Expediente } from "../types/expediente.types";

interface EditExpedienteDialogProps {
  expediente: Expediente | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (id: string, values: UpdateExpedienteFormValues) => void;
}

export function EditExpedienteDialog({
  expediente,
  isSubmitting,
  onClose,
  onSubmit,
}: EditExpedienteDialogProps) {
  const form = useForm<UpdateExpedienteFormValues>({
    resolver: zodResolver(updateExpedienteSchema),
    defaultValues: {
      titulo: "",
      descripcion: "",
      estado: "BORRADOR",
    },
  });

  useEffect(() => {
    if (expediente) {
      form.reset({
        titulo: expediente.titulo,
        descripcion: expediente.descripcion ?? "",
        estado: expediente.estado,
      });
    }
  }, [expediente, form]);

  return (
    <Dialog
      open={Boolean(expediente)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar expediente {expediente?.codigo}</DialogTitle>
          <DialogDescription>
            Los cambios de título y descripción se sincronizan con Alfresco.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) => {
            if (expediente) {
              onSubmit(expediente.id, values);
            }
          })}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="edit-titulo">Título</Label>
            <Input id="edit-titulo" {...form.register("titulo")} />
            {form.formState.errors.titulo && (
              <p className="text-xs text-destructive">
                {form.formState.errors.titulo.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-descripcion">Descripción</Label>
            <Input id="edit-descripcion" {...form.register("descripcion")} />
          </div>

          <div className="space-y-2">
            <Label>Estado</Label>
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
