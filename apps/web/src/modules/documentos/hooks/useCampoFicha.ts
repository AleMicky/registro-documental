import { type UseFormReturn, useWatch } from "react-hook-form";
import type { CatCampoDocumentoItem } from "@/modules/catalogos";
import { NONE_VALUE } from "../components/form/documento-form.constants";
import type { DocumentoFichaFormValues } from "../schemas";

/** Columnas del documento cuyo nombre en el formulario difiere de la clave. */
const NOMBRE_EN_FORMULARIO: Record<string, keyof DocumentoFichaFormValues> = {
  reviso: "revisoTexto",
  proyectosRelacionados: "proyectosRelacionadosTexto",
};

/** Lee y escribe cualquier campo del motor en el formulario de la ficha. */
export function useCampoFicha(form: UseFormReturn<DocumentoFichaFormValues>) {
  const values = useWatch({ control: form.control });

  const leer = (campo: CatCampoDocumentoItem): string => {
    if (!campo.esSistema) return values.metadatosExtra?.[campo.clave] ?? "";
    const key = NOMBRE_EN_FORMULARIO[campo.clave] ?? campo.clave;
    const value = values[key as keyof DocumentoFichaFormValues];
    if (Array.isArray(value)) return value.join(", ");
    return typeof value === "string" && value !== NONE_VALUE ? value : "";
  };

  const escribir = (campo: CatCampoDocumentoItem, value: string) => {
    const options = { shouldDirty: true };
    if (!campo.esSistema) {
      form.setValue(
        "metadatosExtra",
        { ...form.getValues("metadatosExtra"), [campo.clave]: value },
        options,
      );
    } else if (campo.clave === "palabrasClave") {
      form.setValue("palabrasClave", value ? value.split(", ") : [], options);
    } else {
      const key = NOMBRE_EN_FORMULARIO[campo.clave] ?? campo.clave;
      form.setValue(key as keyof DocumentoFichaFormValues, value, options);
    }
  };

  return { leer, escribir, values };
}
