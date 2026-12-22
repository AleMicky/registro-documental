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
import { usePlantillasQuery } from "@/modules/catalogos/hooks/usePlantillas";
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
  const plantillasQuery = usePlantillasQuery(true, open);

  const form = useForm<CreateExpedienteFormValues>({
    resolver: zodResolver(createExpedienteSchema),
    defaultValues: {
      codigo: "",
      titulo: "",
      descripcion: "",
      tipoProyecto: "",
      responsableUnidad: "GPP",
      plantillaCarpetaId: "",
      estado: "BORRADOR",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset();
    }
  }, [open, form]);

  const handleFormSubmit = (values: CreateExpedienteFormValues) => {
    const cleanCode = values.codigo?.trim() || undefined;
    const cleanPlantilla =
      values.plantillaCarpetaId && values.plantillaCarpetaId !== "__NONE__"
        ? values.plantillaCarpetaId
        : undefined;

    onSubmit({
      codigo: cleanCode,
      titulo: values.titulo,
      descripcion: values.descripcion || undefined,
      tipoProyecto: values.tipoProyecto || undefined,
      responsableUnidad: values.responsableUnidad || undefined,
      plantillaCarpetaId: cleanPlantilla,
      estado: values.estado,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuevo proyecto / expediente</DialogTitle>
          <DialogDescription>
            Si dejas el código vacío, se generará automáticamente el correlativo
            maestro PRY-XXX. También puedes aplicar una plantilla de carpetas en
            Alfresco.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(handleFormSubmit)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Código del proyecto (opcional — automático PRY-XXX)"
            htmlFor="exp-codigo"
            error={form.formState.errors.codigo?.message}
          >
            <Input
              id="exp-codigo"
              placeholder="Dejar vacío para PRY-001 automático"
              disabled={isSubmitting}
              {...form.register("codigo")}
            />
          </FormField>

          <FormField
            label="Nombre oficial del proyecto"
            htmlFor="exp-titulo"
            required
            error={form.formState.errors.titulo?.message}
          >
            <Input
              id="exp-titulo"
              placeholder="Construcción de infraestructura complementaria Central Corani"
              {...form.register("titulo")}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Tipo de proyecto (opcional)" htmlFor="exp-tipo">
              <Input
                id="exp-tipo"
                placeholder="Central Hidroeléctrica, Eólica, Civil..."
                {...form.register("tipoProyecto")}
              />
            </FormField>

            <FormField
              label="Gerencia / Unidad responsable"
              htmlFor="exp-unidad"
            >
              <Input
                id="exp-unidad"
                placeholder="GPP, GOM, GAF..."
                {...form.register("responsableUnidad")}
              />
            </FormField>
          </div>

          <FormField label="Plantilla de estructura documental (opcional)">
            <Controller
              control={form.control}
              name="plantillaCarpetaId"
              render={({ field }) => (
                <Select
                  value={field.value || "__NONE__"}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sin plantilla" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">Sin plantilla</SelectItem>
                    {(plantillasQuery.data ?? []).map((tpl) => (
                      <SelectItem key={tpl.id} value={tpl.id}>
                        {tpl.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Descripción (opcional)" htmlFor="exp-descripcion">
            <Input
              id="exp-descripcion"
              placeholder="Detalle del proyecto"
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
              Crear proyecto
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
