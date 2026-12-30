import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import {
  AuthorityAutocomplete,
  type AuthorityAutocompleteOption,
} from "@/modules/repositorio/components/AuthorityAutocomplete";
import { opcionesConConteo } from "../utils/opciones-con-conteo";

interface FiltroSitioProps {
  control: Control<BuscarDocumentosFormValues>;
  options: AuthorityAutocompleteOption[];
  conteo?: Record<string, number>;
  onElegir: (value: string) => void;
}

/** Admite un solo sitio: de él dependen los demás filtros. */
export function FiltroSitio({
  control,
  options,
  conteo,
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
              // Con 0 también se ofrecen: puede haber archivos sin ficha.
              options={opcionesConConteo(options, conteo, [field.value], false)}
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
