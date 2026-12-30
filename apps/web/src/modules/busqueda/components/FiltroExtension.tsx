import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import type { BusquedaOpciones } from "../hooks/useBusquedaOpciones";

interface FiltroExtensionProps {
  control: Control<BuscarDocumentosFormValues>;
  options: BusquedaOpciones["extensiones"];
}

/** No es un metadato: es el formato del archivo, según su catálogo. */
export function FiltroExtension({ control, options }: FiltroExtensionProps) {
  return (
    <div className="min-w-0">
      <FormField label="Extensión del archivo" htmlFor="filtro-extension" compact>
        <Controller
          control={control}
          name="extension"
          render={({ field }) => (
            <AuthorityAutocomplete
              kind="option"
              id="filtro-extension"
              className="h-9 text-xs"
              options={options}
              value={field.value}
              onChange={field.onChange}
              placeholder="Todas"
              emptyMessage="No hay formatos en el catálogo."
            />
          )}
        />
      </FormField>
    </div>
  );
}
