/** Unen palabras y no buscan nada por sí solas. */
const CONECTORES = new Set(
  'a al con de del e el en la las lo los o para por que u un una y'.split(' '),
);
const ENTRE_COMILLAS_O_PALABRA = /"([^"]+)"|“([^”]+)”|«([^»]+)»|[^\s"“”«»]+/gu;
const SIGNOS_EN_LOS_EXTREMOS = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/**
 * Lo que debe aparecer, en cualquier orden: cada palabra por separado y lo
 * escrito entre comillas como frase exacta.
 */
export function separarTerminos(texto: string): string[] {
  const terminos = new Map<string, string>();
  const conectores = new Map<string, string>();
  for (const [todo, ...frases] of texto.matchAll(ENTRE_COMILLAS_O_PALABRA)) {
    const frase = frases.find(Boolean);
    const termino = (frase ?? todo).replace(SIGNOS_EN_LOS_EXTREMOS, '');
    if (!termino) continue;
    const clave = termino.toLowerCase();
    const destino = !frase && CONECTORES.has(clave) ? conectores : terminos;
    destino.set(clave, termino);
  }
  if (terminos.size) return [...terminos.values()];
  if (conectores.size) return [...conectores.values()];
  // Solo signos: se buscan tal cual para no devolverlo todo.
  return texto.trim() ? [texto.trim()] : [];
}
