import { type Control, Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import { Input } from "@/components/ui/input";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import type { FiltroMetadato } from "../hooks/useFiltrosMetadatos";
import { opcionesConConteo } from "../utils/opciones-con-conteo";
import { comoLista, comoTexto } from "../utils/valores-filtro";
import { FiltroRangoFechas } from "./FiltroRangoFechas";
import { SelectorMultiple } from "./SelectorMultiple";

interface FiltroMetadatoFieldProps {
  control: Control<BuscarDocumentosFormValues>;
  filtro: FiltroMetadato;
  conteo?: Record<string, number>;
  /** Al elegir un valor; lo que se escribe espera a Enter o "Buscar". */
  onElegir: () => void;
}

/** Filtro de un campo del catálogo de metadatos, según su tipo de control. */
export function FiltroMetadatoField({
  control,
  filtro,
  conteo,
  onElegir,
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
              <SelectorMultiple
                id={id}
                options={opcionesConConteo(
                  filtro.options,
                  conteo,
                  comoLista(field.value),
                  // Sus valores salen del uso: con 0 son de otra búsqueda.
                  filtro.tipoControl === "LISTA",
                )}
                value={comoLista(field.value)}
                onChange={(value) => {
                  field.onChange(value);
                  onElegir();
                }}
                placeholder="Todos"
                emptyMessage="No hay valores para este dato."
              />
            ) : filtro.tipoControl === "FECHA" ? (
              <FiltroRangoFechas
                id={id}
                label={filtro.label}
                value={comoTexto(field.value)}
                onChange={field.onChange}
                onCompletar={onElegir}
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
                value={comoTexto(field.value)}
                onChange={field.onChange}
              />
            )}
          </FormField>
        </div>
      )}
    />
  );
}
