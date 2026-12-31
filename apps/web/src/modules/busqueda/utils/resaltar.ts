import type { SegmentoTexto } from "@/modules/documentos";

/** Sin tildes ni mayúsculas, con un carácter de salida por cada uno de entrada. */
const simplificar = (caracteres: string[]) =>
  caracteres
    .map((c) => c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase())
    .map((simple, i) => (simple.length === caracteres[i].length ? simple : caracteres[i]))
    .join("");

/** Parte el texto marcando dónde aparece alguno de los términos. */
export function resaltar(texto: string, terminos: string[]): SegmentoTexto[] {
  const compuesto = texto.normalize("NFC");
  const base = simplificar([...compuesto]);
  const marcado = new Array<boolean>(compuesto.length).fill(false);
  for (const termino of terminos) {
    const buscado = simplificar([...termino.normalize("NFC")]);
    if (!buscado) continue;
    for (
      let i = base.indexOf(buscado);
      i >= 0;
      i = base.indexOf(buscado, i + buscado.length)
    ) {
      marcado.fill(true, i, i + buscado.length);
    }
  }
  const segmentos: SegmentoTexto[] = [];
  for (let i = 0; i < compuesto.length; i++) {
    const ultimo = segmentos.at(-1);
    if (ultimo?.resaltado === marcado[i]) ultimo.texto += compuesto[i];
    else segmentos.push({ texto: compuesto[i], resaltado: marcado[i] });
  }
  return segmentos;
}

export const coincide = (texto: string, terminos: string[]) =>
  resaltar(texto, terminos).some((s) => s.resaltado);
