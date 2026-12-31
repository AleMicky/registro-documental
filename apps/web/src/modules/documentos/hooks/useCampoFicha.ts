import { type UseFormReturn, useWatch } from "react-hook-form";
import type { CatCampoDocumentoItem } from "@/modules/catalogos";
import type { DocumentoFichaFormValues } from "../schemas";
import { nombreEnFormulario, valorDeCampo } from "../utils/valor-de-campo";

/** Lee y escribe cualquier campo del motor en el formulario de la ficha. */
export function useCampoFicha(form: UseFormReturn<DocumentoFichaFormValues>) {
  const values = useWatch({ control: form.control });

  const leer = (campo: CatCampoDocumentoItem) => valorDeCampo(values, campo);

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
      form.setValue(nombreEnFormulario(campo.clave), value, options);
    }
  };

  return { leer, escribir, values };
}
