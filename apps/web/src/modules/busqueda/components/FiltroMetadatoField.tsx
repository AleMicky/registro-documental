import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import { Input } from "@/components/ui/input";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import type { FiltroMetadato } from "../hooks/useFiltrosMetadatos";
import { FiltroRangoFechas } from "./FiltroRangoFechas";

interface FiltroMetadatoFieldProps {
  control: Control<BuscarDocumentosFormValues>;
  filtro: FiltroMetadato;
}

/** Filtro de un campo del catálogo de metadatos, según su tipo de control. */
export function FiltroMetadatoField({
  control,
  filtro,
}: FiltroMetadatoFieldProps) {
  const id = `filtro-meta-${filtro.clave}`;

  return (
    <Controller
      control={control}
      name={`metadatos.${filtro.clave}`}
      render={({ field, fieldState }) => (
        <div className="min-w-0">
          <FormField
            label={filtro.label}
            htmlFor={id}
            error={fieldState.error?.message}
            compact
          >
            {filtro.options ? (
              <AuthorityAutocomplete
                kind="option"
                id={id}
                className="h-9 text-xs"
                options={filtro.options}
                value={field.value ?? ""}
                onChange={field.onChange}
                placeholder="Todos"
                emptyMessage="Este metadato aún no tiene valores."
              />
            ) : filtro.tipoControl === "FECHA" ? (
              <FiltroRangoFechas
                id={id}
                label={filtro.label}
                value={field.value ?? ""}
                onChange={field.onChange}
              />
            ) : (
              <Input
                id={id}
                type={filtro.tipoControl === "NUMERO" ? "number" : "text"}
                step="any"
                className="h-9 bg-background text-xs md:text-xs"
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value ?? ""}
                onChange={field.onChange}
              />
            )}
          </FormField>
        </div>
      )}
    />
  );
}
