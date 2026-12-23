import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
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
  type CreateSitioFormValues,
  createSitioSchema,
} from "@/modules/repositorio/schemas/sitios.schema";
import type { CreateSitioPayload } from "@/modules/repositorio/types/sitios.types";
import { slugify } from "@/modules/repositorio/components/sitio-form-dialog/SitioFormDialog.shared";

export function CreateSitioForm({
  isSubmitting,
  errorMessage,
  onClose,
  onCreate,
}: {
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onCreate: (payload: CreateSitioPayload) => void;
}) {
  const [idManuallyEdited, setIdManuallyEdited] = useState(false);

  const form = useForm<CreateSitioFormValues>({
    resolver: zodResolver(createSitioSchema),
    defaultValues: {
      title: "",
      id: "",
      visibility: "PRIVATE",
      description: "",
    },
  });

  const watchedId = useWatch({ control: form.control, name: "id" });

  const handleSubmit = (values: CreateSitioFormValues) => {
    onCreate({
      id: values.id || undefined,
      title: values.title,
      description: values.description || undefined,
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
        htmlFor="create-sitio-title"
        required
        error={form.formState.errors.title?.message}
      >
        <Controller
          control={form.control}
          name="title"
          render={({ field }) => (
            <Input
              id="create-sitio-title"
              placeholder="Ej. Gerencia Legal"
              maxLength={150}
              disabled={isSubmitting}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(e) => {
                field.onChange(e.target.value);
                if (!idManuallyEdited) {
                  form.setValue("id", slugify(e.target.value), {
                    shouldValidate: form.formState.isSubmitted,
                  });
                }
              }}
            />
          )}
        />
      </FormField>

      <FormField
        label="Identificador corto (ID / URL)"
        htmlFor="create-sitio-id"
        hint={`Se usará en la ruta del repositorio (/Sites/${watchedId || "mi-sitio"}).`}
        error={form.formState.errors.id?.message}
      >
        <Controller
          control={form.control}
          name="id"
          render={({ field }) => (
            <Input
              id="create-sitio-id"
              placeholder="gerencia-legal"
              maxLength={64}
              disabled={isSubmitting}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(e) => {
                setIdManuallyEdited(true);
                field.onChange(e.target.value);
              }}
            />
          )}
        />
      </FormField>

      <FormField
        label="Visibilidad"
        htmlFor="create-sitio-visibility"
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
              <SelectTrigger id="create-sitio-visibility" className="w-full">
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
        htmlFor="create-sitio-description"
        error={form.formState.errors.description?.message}
      >
        <Input
          id="create-sitio-description"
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
          Crear sitio
        </Button>
      </DialogFooter>
    </form>
  );
}
