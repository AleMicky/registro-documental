import {
  AlignLeft,
  BookOpen,
  Calendar,
  CircleDot,
  Hash,
  List,
  ListChecks,
  ToggleLeft,
  Type,
} from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { TIPOS_CONTROL_OPTIONS } from "@/modules/catalogos/schemas/campos-documento.schema";
import { tipoControlCompatible } from "./tipoControlCompatible";

type TipoControl = (typeof TIPOS_CONTROL_OPTIONS)[number]["value"];

const ICONOS: Record<TipoControl, typeof Type> = {
  TEXTO: Type,
  TEXTAREA: AlignLeft,
  NUMERO: Hash,
  FECHA: Calendar,
  BOOLEANO: ToggleLeft,
  SELECCION: CircleDot,
  SELECCION_MULTIPLE: ListChecks,
  LISTA: List,
  SELECT_CATALOGO: BookOpen,
};

interface TipoDatoPickerProps {
  field: UseFormRegisterReturn;
  disabled: boolean;
  /** Al editar, el tipo guardado: solo se ofrecen los compatibles. */
  actual?: string;
}

export function TipoDatoPicker({
  field,
  disabled,
  actual,
}: TipoDatoPickerProps) {
  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-medium">
        Tipo de dato<span className="ml-0.5 text-destructive">*</span>
      </legend>
      <div className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2 sm:grid-cols-3">
        {TIPOS_CONTROL_OPTIONS.map((opt) => {
          const Icono = ICONOS[opt.value];
          return (
            <label key={opt.value} className="min-w-0">
              <input
                type="radio"
                value={opt.value}
                className="peer sr-only"
                disabled={
                  actual !== undefined &&
                  !tipoControlCompatible(actual, opt.value)
                }
                {...field}
              />
              <span className="flex h-full cursor-pointer items-center gap-2 rounded-md border border-border/80 px-2.5 py-2 text-xs leading-tight transition-colors hover:bg-muted/60 peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:font-medium peer-checked:text-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-60">
                <Icono className="size-3.5 shrink-0" />
                <span className="min-w-0 break-words">{opt.label}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
