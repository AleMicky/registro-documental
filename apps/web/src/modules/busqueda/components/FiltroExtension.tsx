import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import type { AuthorityAutocompleteOption } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { SelectorMultiple } from "./SelectorMultiple";

interface FiltroExtensionProps {
  control: Control<BuscarDocumentosFormValues>;
  /** Formatos activos del catálogo. */
  options: AuthorityAutocompleteOption[];
  onElegir: () => void;
}

export function FiltroExtension({
  control,
  options,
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
              // Sin cifra: solo se cuentan las fichas y aquí hay más archivos.
              options={options}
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
