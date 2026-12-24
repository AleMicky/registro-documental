import type { CampoOpcionItem } from "../../types/campo-opciones.types";

/**
 * Una opción sin condiciones siempre se muestra. Con condiciones, cada campo
 * padre referido debe tener seleccionado alguno de los códigos permitidos.
 */
export function cumpleCondiciones(
  opcion: CampoOpcionItem,
  valores: Record<string, string>,
): boolean {
  const campos = new Set(opcion.padres.map((p) => p.campoClave));
  return Array.from(campos).every((clave) => {
    const elegidos = (valores[clave] ?? "").split(",").map((v) => v.trim());
    return opcion.padres.some(
      (p) => p.campoClave === clave && elegidos.includes(p.codigo),
    );
  });
}
