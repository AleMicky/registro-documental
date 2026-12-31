import type { CatCampoDocumentoItem } from "@/modules/catalogos";
import type { ValorSugerido } from "../types/sugerencias-ia.types";

type Campo = Pick<CatCampoDocumentoItem, "clave" | "etiqueta" | "esSistema">;

interface RepartirParams<T extends Campo> {
  valores: Record<string, ValorSugerido>;
  campos: T[];
  /** Claves que el formulario muestra. */
  visibles: Set<string>;
  leer: (campo: T) => string;
  /** El valor lo puso el sistema y no la persona. */
  esAutomatico: (clave: string, actual: string) => boolean;
}

export const textoSugerido = (valor: ValorSugerido) =>
  Array.isArray(valor) ? valor.join(", ") : String(valor);

/** Separa lo que se puede escribir de lo que la persona ya completó. */
export function repartirSugerencias<T extends Campo>({
  valores,
  campos,
  visibles,
  leer,
  esAutomatico,
}: RepartirParams<T>) {
  const aplicar: { campo: T; valor: string }[] = [];
  const conservados: { campo: T; valor: string }[] = [];
  for (const campo of campos) {
    const sugerido = valores[campo.clave];
    if (sugerido === undefined || !visibles.has(campo.clave)) continue;
    const valor = textoSugerido(sugerido);
    const actual = leer(campo).trim();
    if (!actual || actual === valor || esAutomatico(campo.clave, actual)) {
      aplicar.push({ campo, valor });
    } else {
      conservados.push({ campo, valor });
    }
  }
  return { aplicar, conservados };
}
