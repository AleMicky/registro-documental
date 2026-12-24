import { type UseFormReturn, useWatch } from "react-hook-form";
import type { DocumentoFichaFormValues } from "../schemas";

/** Valores del formulario por clave de campo, para las listas dependientes. */
export function useValoresCondiciones(
  form: UseFormReturn<DocumentoFichaFormValues>,
): Record<string, string> {
  const [metadatosExtra, tipoDocumental, etapa, especialidad, palabras] =
    useWatch({
      control: form.control,
      name: [
        "metadatosExtra",
        "tipoDocumental",
        "etapaCodigo",
        "especialidadCodigo",
        "palabrasClave",
      ],
    });

  return {
    ...metadatosExtra,
    tipoDocumental: tipoDocumental ?? "",
    etapaCodigo: etapa ?? "",
    especialidadCodigo: especialidad ?? "",
    palabrasClave: (palabras ?? []).join(", "),
  };
}
