import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import {
  AuthorityAutocomplete,
  type AuthorityAutocompleteOption,
} from "@/modules/repositorio/components/AuthorityAutocomplete";
import { opcionesConConteo } from "../utils/opciones-con-conteo";

interface FiltroListaProps {
  control: Control<BuscarDocumentosFormValues>;
  name: "sitio" | "extension";
  label: string;
  allLabel: string;
  emptyMessage: string;
  options: AuthorityAutocompleteOption[];
  conteo?: Record<string, number>;
  onElegir: (value: string) => void;
}

/** Filtros que no son metadatos: dónde está el archivo y su formato. */
export function FiltroLista({
  control,
  name,
  label,
  allLabel,
  emptyMessage,
  options,
  conteo,
  onElegir,
}: FiltroListaProps) {
  return (
    <div className="min-w-0">
      <FormField label={label} htmlFor={`filtro-${name}`} compact>
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <AuthorityAutocomplete
              kind="option"
              id={`filtro-${name}`}
              className="h-9 text-xs"
              // Con 0 también se ofrecen: puede haber archivos sin ficha.
              options={opcionesConConteo(options, conteo, field.value, false)}
              value={field.value}
              onChange={(value) => {
                field.onChange(value);
                onElegir(value);
              }}
              placeholder={allLabel}
              emptyMessage={emptyMessage}
            />
          )}
        />
      </FormField>
    </div>
  );
}
