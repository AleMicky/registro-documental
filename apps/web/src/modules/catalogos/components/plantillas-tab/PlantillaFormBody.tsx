import { zodResolver } from "@hookform/resolvers/zod";
import { Folder, FolderLock, Loader2, Plus, Sparkles } from "lucide-react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  type PlantillaFormValues,
  plantillaFormSchema,
} from "@/modules/catalogos/schemas/plantillas.schema";
import type { CatPlantillaCarpeta } from "@/modules/catalogos/types/plantillas.types";
import {
  FormSection,
  SwitchCard,
} from "@/modules/catalogos/components/CatalogosUi";
import { PRESET_CONTRACT_FOLDERS } from "@/modules/catalogos/components/plantillas-tab/PRESET_CONTRACT_FOLDERS";
import { PlantillaFormBodySection } from "@/modules/catalogos/components/plantilla-form-body/PlantillaFormBodySection";

export function PlantillaFormBody({
  plantilla,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  plantilla: CatPlantillaCarpeta | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: PlantillaFormValues) => void;
}) {
  const isEditing = Boolean(plantilla);
  const form = useForm<PlantillaFormValues>({
    resolver: zodResolver(plantillaFormSchema),
    defaultValues: {
      nombre: plantilla?.nombre ?? "",
      descripcion: plantilla?.descripcion ?? "",
      activo: plantilla?.activo ?? true,
      estructura:
        plantilla && plantilla.estructura.length > 0
          ? plantilla.estructura.map((n) => ({
              name: n.name,
              title: n.title ?? "",
              breakInheritance: Boolean(n.breakInheritance),
            }))
          : [
              {
                name: "01_Antecedentes",
                title: "Antecedentes",
                breakInheritance: false,
              },
            ],
    },
  });

  const { fields, append, remove, move, replace } = useFieldArray({
    control: form.control,
    name: "estructura",
  });

  const watchedNombre = useWatch({ control: form.control, name: "nombre" });
  const watchedEstructura = useWatch({
    control: form.control,
    name: "estructura",
  });

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormSection title="Información general">
        <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
          <FormField
            label="Nombre de la plantilla"
            htmlFor="plantilla-nombre"
            required
            error={form.formState.errors.nombre?.message}
          >
            <Input
              id="plantilla-nombre"
              placeholder="Ej. Proceso de Contratación"
              className="h-9"
              disabled={isSubmitting}
              {...form.register("nombre")}
            />
          </FormField>

          <Controller
            control={form.control}
            name="activo"
            render={({ field }) => (
              <SwitchCard
                id="plantilla-activo"
                title="Plantilla activa"
                description="Aplicable desde Repositorio."
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          <div className="sm:col-span-2">
            <FormField
              label="Descripción"
              htmlFor="plantilla-desc"
              error={form.formState.errors.descripcion?.message}
            >
              <Input
                id="plantilla-desc"
                placeholder="Cuándo usar esta estructura de subcarpetas"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("descripcion")}
              />
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormSection title={`Subcarpetas (${fields.length})`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!isEditing ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-primary"
              onClick={() => replace(PRESET_CONTRACT_FOLDERS)}
              disabled={isSubmitting}
            >
              <Sparkles className="size-3" />
              Cargar ejemplo
            </Button>
          ) : (
            <span />
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 gap-1 px-2.5 text-xs"
            disabled={isSubmitting}
            onClick={() =>
              append({
                name: `${String(fields.length + 1).padStart(2, "0")}_Subcarpeta`,
                title: "",
                breakInheritance: false,
              })
            }
          >
            <Plus className="size-3" />
            Agregar subcarpeta
          </Button>
        </div>

        {form.formState.errors.estructura?.message && (
          <p className="text-xs text-destructive">
            {form.formState.errors.estructura.message}
          </p>
        )}

        <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-lg border bg-muted/20 p-2">
          {fields.map((field, index) => (
            <PlantillaFormBodySection
              key={field.id}
              field={field}
              isSubmitting={isSubmitting}
              form={form}
              index={index}
              move={move}
              fields={fields}
              remove={remove}
            />
          ))}
        </div>

        <div className="rounded-md border border-border/70 bg-muted/25 px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-foreground">
            <Folder className="size-3.5 text-amber-600 dark:text-amber-400" />
            <span>{watchedNombre?.trim() || "Carpeta destino"}/</span>
          </div>
          <div className="mt-1 ml-2 space-y-0.5 border-l border-border/80 pl-2.5">
            {(watchedEstructura ?? []).map((node, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-1.5">
                {node.breakInheritance ? (
                  <FolderLock className="size-3 shrink-0 text-destructive" />
                ) : (
                  <Folder className="size-3 shrink-0 text-muted-foreground" />
                )}
                <span className="font-mono text-[11px] text-foreground">
                  {node.name?.trim() || `(subcarpeta ${idx + 1})`}
                </span>
                {node.title?.trim() && (
                  <span className="text-[11px] text-muted-foreground">
                    — {node.title}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </FormSection>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
          {isEditing ? "Guardar cambios" : "Crear plantilla"}
        </Button>
      </DialogFooter>
    </form>
  );
}
