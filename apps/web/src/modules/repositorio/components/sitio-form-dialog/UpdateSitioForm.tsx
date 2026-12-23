import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type UpdateSitioFormValues,
  updateSitioSchema,
} from "@/modules/repositorio/schemas/sitios.schema";
import type {
  AlfrescoSiteVisibility,
  RepositorioSitio,
  UpdateSitioPayload,
} from "@/modules/repositorio/types/sitios.types";

export function UpdateSitioForm({
  sitio,
  isSubmitting,
  errorMessage,
  onClose,
  onUpdate,
}: {
  sitio: RepositorioSitio;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onUpdate: (siteId: string, payload: UpdateSitioPayload) => void;
}) {
  const normalizedVisibility: AlfrescoSiteVisibility =
    sitio.visibility === "PUBLIC" ||
    sitio.visibility === "MODERATED" ||
    sitio.visibility === "PRIVATE"
      ? sitio.visibility
      : "PRIVATE";

  const form = useForm<UpdateSitioFormValues>({
    resolver: zodResolver(updateSitioSchema),
    defaultValues: {
      title: sitio.title,
      visibility: normalizedVisibility,
      description: sitio.description ?? "",
    },
  });

  const handleSubmit = (values: UpdateSitioFormValues) => {
    onUpdate(sitio.id, {
      title: values.title,
      description: values.description,
      visibility: values.visibility,
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormField
        label="Nombre del sitio"
        htmlFor="edit-sitio-title"
        required
        error={form.formState.errors.title?.message}
      >
        <Input
          id="edit-sitio-title"
          placeholder="Ej. Gerencia Legal"
          maxLength={150}
          disabled={isSubmitting}
          {...form.register("title")}
        />
      </FormField>

      <FormField
        label="Identificador corto (inmutable)"
        htmlFor="edit-sitio-id"
      >
        <Input id="edit-sitio-id" value={sitio.id} disabled />
      </FormField>

      <FormField
        label="Visibilidad"
        htmlFor="edit-sitio-visibility"
        required
        error={form.formState.errors.visibility?.message}
      >
        <Controller
          control={form.control}
          name="visibility"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={isSubmitting}
            >
              <SelectTrigger id="edit-sitio-visibility" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PRIVATE">
                  Privado (solo miembros y grupos asignados)
                </SelectItem>
                <SelectItem value="MODERATED">
                  Moderado (visible, ingreso requiere aprobación)
                </SelectItem>
                <SelectItem value="PUBLIC">
                  Público (visible para todos los usuarios)
                </SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField
        label="Descripción"
        htmlFor="edit-sitio-description"
        error={form.formState.errors.description?.message}
      >
        <Input
          id="edit-sitio-description"
          placeholder="Descripción breve del alcance documental"
          maxLength={500}
          disabled={isSubmitting}
          {...form.register("description")}
        />
      </FormField>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          Guardar cambios
        </Button>
      </DialogFooter>
    </form>
  );
}
