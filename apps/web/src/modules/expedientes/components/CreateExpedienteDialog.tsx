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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePreviewCorrelativoQuery } from "@/modules/catalogos";
import {
  type CreateExpedienteFormValues,
  createExpedienteSchema,
  EXPEDIENTE_ESTADO_LABELS,
  EXPEDIENTE_ESTADOS,
} from "../schemas/expediente.schema";
import type { CreateExpedientePayload } from "../types/expediente.types";

interface CreateExpedienteDialogProps {
  open: boolean;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CreateExpedientePayload) => void;
}

export function CreateExpedienteDialog({
  open,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: CreateExpedienteDialogProps) {
  const correlativoPreviewQuery = usePreviewCorrelativoQuery(
    { entidad: "EXPEDIENTE" },
    open,
  );
  const correlativoPreview = correlativoPreviewQuery.data;
  const hasAutoSerie = Boolean(
    correlativoPreview?.hasSerie && correlativoPreview.autoAsignar,
  );
  const manualCodigoBlocked = Boolean(
    correlativoPreview?.hasSerie && !correlativoPreview.permitirManual,
  );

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

  const handleFormSubmit = (values: CreateExpedienteFormValues) => {
    const cleanCode = manualCodigoBlocked ? "" : values.codigo.trim();
    if (!cleanCode && !hasAutoSerie) {
      form.setError("codigo", {
        type: "manual",
        message: "El código es obligatorio.",
      });
      return;
    }

    onSubmit({
      codigo: cleanCode || undefined,
      titulo: values.titulo,
      descripcion: values.descripcion || undefined,
      estado: values.estado,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuevo expediente</DialogTitle>
          <DialogDescription>
            Se registrará en PostgreSQL y se creará su carpeta en Alfresco.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(handleFormSubmit)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label={
              hasAutoSerie ? "Código (automático al guardar)" : "Código"
            }
            htmlFor="exp-codigo"
            required={!hasAutoSerie}
            error={form.formState.errors.codigo?.message}
          >
            <div className="space-y-1">
              <Input
                id="exp-codigo"
                placeholder={
                  correlativoPreview?.proximoCodigo ?? "EXP-2026-0001"
                }
                disabled={isSubmitting || manualCodigoBlocked}
                {...form.register("codigo")}
              />
              {correlativoPreview?.hasSerie &&
                correlativoPreview.proximoCodigo && (
                  <p className="text-[11px] text-muted-foreground">
                    {manualCodigoBlocked
                      ? "Asignación automática obligatoria: "
                      : hasAutoSerie
                        ? "Si lo dejas vacío se asignará: "
                        : "Próximo correlativo de serie: "}
                    <span className="font-mono font-medium text-foreground">
                      {correlativoPreview.proximoCodigo}
                    </span>
                  </p>
                )}
            </div>
          </FormField>

          <FormField
            label="Título"
            htmlFor="exp-titulo"
            required
            error={form.formState.errors.titulo?.message}
          >
            <Input
              id="exp-titulo"
              placeholder="Contratación de servicios..."
              {...form.register("titulo")}
            />
          </FormField>

          <FormField label="Descripción (opcional)" htmlFor="exp-descripcion">
            <Input
              id="exp-descripcion"
              placeholder="Detalle del expediente"
              {...form.register("descripcion")}
            />
          </FormField>

          <FormField label="Estado inicial">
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
          </FormField>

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
