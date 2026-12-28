import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import { ALL_VALUE } from "../constants/busqueda.constants";

interface FiltroSelectProps {
  control: Control<BuscarDocumentosFormValues>;
  name:
    | "tipoDocumental"
    | "especialidadCodigo"
    | "etapaCodigo"
    | "confidencialidad"
    | "estado"
    | "expedienteId";
  label: string;
  allLabel: string;
  options: { value: string; label: string }[];
}

export function FiltroSelect({
  control,
  name,
  label,
  allLabel,
  options,
}: FiltroSelectProps) {
  return (
    <div className="min-w-0">
      <FormField label={label} htmlFor={`filtro-${name}`} compact>
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <Select
              value={field.value}
              // Radix emite "" si el valor llega antes que sus opciones.
              onValueChange={(value) => value && field.onChange(value)}
            >
              <SelectTrigger
                id={`filtro-${name}`}
                size="sm"
                className="h-8 w-full bg-background text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value={ALL_VALUE} className="text-xs">
                  {allLabel}
                </SelectItem>
                {options.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="text-xs"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
    </div>
  );
}
