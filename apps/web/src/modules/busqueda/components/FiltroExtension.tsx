import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import type { AuthorityAutocompleteOption } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { opcionesConConteo } from "../utils/opciones-con-conteo";
import { SelectorMultiple } from "./SelectorMultiple";

interface FiltroExtensionProps {
  control: Control<BuscarDocumentosFormValues>;
  /** Formatos activos del catálogo. */
  options: AuthorityAutocompleteOption[];
  conteo?: Record<string, number>;
  onElegir: () => void;
}

export function FiltroExtension({
  control,
  options,
  conteo,
  onElegir,
}: FiltroExtensionProps) {
  return (
    <div className="min-w-0">
      <FormField
        label="Extensión del archivo"
        htmlFor="filtro-extension"
        compact
      >
        <Controller
          control={control}
          name="extension"
          render={({ field }) => (
            <SelectorMultiple
              id="filtro-extension"
              // Con 0 también se ofrecen: puede haber archivos sin ficha.
              options={opcionesConConteo(options, conteo, field.value, false)}
              value={field.value}
              onChange={(value) => {
                field.onChange(value);
                onElegir();
              }}
              placeholder="Todas"
              emptyMessage="No hay formatos en el catálogo."
            />
          )}
        />
      </FormField>
    </div>
  );
}
