import { Trash2 } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";
import { ActionIconButton } from "@/components/common";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { CamposLoteModel } from "@/modules/catalogos/hooks/campos-lote/useCamposLoteModel";
import { admiteOpciones, TIPOS_LOTE } from "./camposLote.shared";

export const LOTE_GRID =
  "grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-2 md:grid-cols-[minmax(0,1fr)_190px_190px_64px_32px]";

interface CamposLoteFilaRowProps {
  model: CamposLoteModel;
  index: number;
  secciones: Array<{ value: string; label: string }>;
}

export function CamposLoteFilaRow({
  model,
  index,
  secciones,
}: CamposLoteFilaRowProps) {
  const { form, fields, isPending } = model;
  const error = form.formState.errors.filas?.[index]?.etiqueta?.message;

  const tipo = useWatch({
    control: form.control,
    name: `filas.${index}.tipoControl`,
  });
  const errorOpciones = form.formState.errors.filas?.[index]?.opciones?.message;

  return (
    <div
      className={`${LOTE_GRID} rounded-lg border border-border/70 p-2 md:border-0 md:p-0`}
    >
      <div className="col-span-2 min-w-0 md:col-span-1">
        <Input
          className="h-8 text-xs"
          placeholder="Nombre del campo"
          aria-label={`Nombre del campo ${index + 1}`}
          autoFocus={index === 0}
          disabled={isPending}
          {...form.register(`filas.${index}.etiqueta`, {
            onChange: (e) => model.handleNombre(index, e.target.value),
          })}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            model.handleEnter(index);
          }}
          onPaste={(e) => {
            const texto = e.clipboardData.getData("text");
            if (model.handlePegar(index, texto)) e.preventDefault();
          }}
        />
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>
      <Controller
        control={form.control}
        name={`filas.${index}.tipoControl`}
        render={({ field }) => (
          <Select
            value={field.value}
            onValueChange={field.onChange}
            disabled={isPending}
          >
            <SelectTrigger
              className="h-8 w-full text-xs"
              aria-label="Tipo de dato"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIPOS_LOTE.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      <Controller
        control={form.control}
        name={`filas.${index}.grupo`}
        render={({ field }) => (
          <Select
            value={field.value}
            onValueChange={field.onChange}
            disabled={isPending}
          >
            <SelectTrigger className="h-8 w-full text-xs" aria-label="Sección">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {secciones.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      <label className="flex h-8 items-center gap-2 text-xs md:justify-center">
        <Controller
          control={form.control}
          name={`filas.${index}.obligatorio`}
          render={({ field }) => (
            <Switch
              checked={field.value}
              onCheckedChange={field.onChange}
              disabled={isPending}
              aria-label="Obligatorio"
            />
          )}
        />
        <span className="md:hidden">Obligatorio</span>
      </label>
      <div className="flex justify-end">
        <ActionIconButton
          label="Quitar fila"
          icon={<Trash2 className="size-3.5" />}
          disabled={isPending || fields.length === 1}
          onClick={() => model.remove(index)}
        />
      </div>
      {admiteOpciones(tipo) && (
        <div className="col-span-full min-w-0 md:pl-4">
          <Input
            className="h-8 text-xs"
            placeholder="Opciones separadas por coma: Civil, Eléctrica, Mecánica"
            aria-label={`Opciones del campo ${index + 1}`}
            aria-invalid={Boolean(errorOpciones)}
            disabled={isPending}
            {...form.register(`filas.${index}.opciones`)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              model.handleEnter(index);
            }}
          />
          {errorOpciones && (
            <p className="mt-1 text-xs text-destructive">{errorOpciones}</p>
          )}
        </div>
      )}
    </div>
  );
}
