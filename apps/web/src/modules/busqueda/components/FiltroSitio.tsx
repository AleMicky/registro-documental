import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import {
  AuthorityAutocomplete,
  type AuthorityAutocompleteOption,
} from "@/modules/repositorio/components/AuthorityAutocomplete";

interface FiltroSitioProps {
  control: Control<BuscarDocumentosFormValues>;
  options: AuthorityAutocompleteOption[];
  onElegir: (value: string) => void;
}

/** Admite un solo sitio: de él dependen los demás filtros. */
export function FiltroSitio({
  control,
  options,
  onElegir,
}: FiltroSitioProps) {
  return (
    <div className="min-w-0">
      <FormField label="Sitio" htmlFor="filtro-sitio" compact>
        <Controller
          control={control}
          name="sitio"
          render={({ field }) => (
            <AuthorityAutocomplete
              kind="option"
              id="filtro-sitio"
              className="h-9 text-xs"
              // Sin cifra: solo se cuentan las fichas y aquí hay más archivos.
              options={options}
              value={field.value}
              onChange={(value) => {
                field.onChange(value);
                onElegir(value);
              }}
              placeholder="Todos mis sitios"
              emptyMessage="No hay sitios disponibles."
            />
          )}
        />
      </FormField>
    </div>
  );
}
