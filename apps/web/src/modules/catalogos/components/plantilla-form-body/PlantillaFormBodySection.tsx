import type { UseFieldArrayMove, UseFieldArrayRemove } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { ArrowDown, ArrowUp, Lock, Trash2 } from "lucide-react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

interface PlantillaFormBodySectionProps {
  field: { name: string; title: string; breakInheritance: boolean } & Record<
    "id",
    string
  > & { disabled?: boolean | undefined };
  isSubmitting: boolean;
  form: UseFormReturn<
    {
      nombre: string;
      descripcion: string;
      activo: boolean;
      estructura: { name: string; title: string; breakInheritance: boolean }[];
    },
    any,
    {
      nombre: string;
      descripcion: string;
      activo: boolean;
      estructura: { name: string; title: string; breakInheritance: boolean }[];
    }
  >;
  index: number;
  move: UseFieldArrayMove;
  fields: ({ name: string; title: string; breakInheritance: boolean } & Record<
    "id",
    string
  > & { disabled?: boolean | undefined })[];
  remove: UseFieldArrayRemove;
}

export function PlantillaFormBodySection({
  field,
  isSubmitting,
  form,
  index,
  move,
  fields,
  remove,
}: PlantillaFormBodySectionProps) {
  return (
    <div
      key={field.id}
      className="grid gap-2 rounded-md border bg-background p-2 sm:grid-cols-12 sm:items-center"
    >
      <div className="sm:col-span-4">
        <Input
          placeholder="01_Informes"
          className="h-7.5 font-mono text-xs"
          disabled={isSubmitting}
          {...form.register(`estructura.${index}.name`)}
        />
        {form.formState.errors.estructura?.[index]?.name?.message && (
          <p className="mt-0.5 text-[10px] text-destructive">
            {form.formState.errors.estructura[index]?.name?.message}
          </p>
        )}
      </div>

      <div className="sm:col-span-4">
        <Input
          placeholder="Título descriptivo"
          className="h-7.5 text-xs"
          disabled={isSubmitting}
          {...form.register(`estructura.${index}.title`)}
        />
      </div>

      <div className="flex items-center justify-between gap-1.5 sm:col-span-2">
        <span
          className="flex items-center gap-1 text-[11px] text-muted-foreground"
          title="Rompe herencia ACL"
        >
          <Lock className="size-3" />
          ACL
        </span>
        <Controller
          control={form.control}
          name={`estructura.${index}.breakInheritance`}
          render={({ field: switchField }) => (
            <Switch
              checked={switchField.value}
              onCheckedChange={switchField.onChange}
              disabled={isSubmitting}
            />
          )}
        />
      </div>

      <div className="flex items-center justify-end gap-0.5 sm:col-span-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6 text-muted-foreground"
          disabled={index === 0 || isSubmitting}
          onClick={() => move(index, index - 1)}
          aria-label="Subir"
        >
          <ArrowUp className="size-3" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6 text-muted-foreground"
          disabled={index === fields.length - 1 || isSubmitting}
          onClick={() => move(index, index + 1)}
          aria-label="Bajar"
        >
          <ArrowDown className="size-3" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6 text-destructive hover:text-destructive"
          disabled={fields.length <= 1 || isSubmitting}
          onClick={() => remove(index)}
          aria-label="Quitar"
        >
          <Trash2 className="size-3" />
        </Button>
      </div>
    </div>
  );
}
