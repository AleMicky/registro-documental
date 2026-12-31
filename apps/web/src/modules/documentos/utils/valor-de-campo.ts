import type { DeepPartial } from "react-hook-form";
import type { CatCampoDocumentoItem } from "@/modules/catalogos";
import { NONE_VALUE } from "../components/form/documento-form.constants";
import type { DocumentoFichaFormValues } from "../schemas";

/** Columnas del documento cuyo nombre en el formulario difiere de la clave. */
const NOMBRE_EN_FORMULARIO: Record<string, keyof DocumentoFichaFormValues> = {
  reviso: "revisoTexto",
  proyectosRelacionados: "proyectosRelacionadosTexto",
};

export const nombreEnFormulario = (clave: string) =>
  NOMBRE_EN_FORMULARIO[clave] ?? (clave as keyof DocumentoFichaFormValues);

/** Valor de un campo del motor como texto; vacío si no está definido. */
export function valorDeCampo(
  values: DeepPartial<DocumentoFichaFormValues>,
  campo: Pick<CatCampoDocumentoItem, "clave" | "esSistema">,
): string {
  if (!campo.esSistema) return values.metadatosExtra?.[campo.clave] ?? "";
  const value = values[nombreEnFormulario(campo.clave)];
  if (Array.isArray(value)) return value.join(", ");
  return typeof value === "string" && value !== NONE_VALUE ? value : "";
}
