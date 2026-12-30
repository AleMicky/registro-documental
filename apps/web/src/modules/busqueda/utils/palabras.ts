/** Palabras del idioma que unen a otras y no buscan nada por sí solas. */
const CONECTORES = new Set(
  "a al con de del e el en la las lo los o para por que sean u un una y".split(
    " ",
  ),
);
/** Lo que se busca siempre son documentos: nombrarlos no acota nada. */
const RELLENO = new Set(
  "archivo archivos buscar documento documentos mostrar todas todos".split(" "),
);

export interface Palabra {
  original: string;
  /** Minúsculas, sin tildes ni signos en los extremos. */
  normal: string;
}

/** Qué tan literal fue la coincidencia: menor es mejor. */
export type Cercania = 0 | 1 | 2;

export const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

export const separar = (texto: string): Palabra[] =>
  texto
    // "tipo:acta" son dos palabras.
    .replace(/(\p{L}):/gu, "$1 ")
    .split(/\s+/)
    .map((original) => ({ original, normal: normalizar(original) }))
    .filter((p) => p.normal);

export const esConector = (normal: string) => CONECTORES.has(normal);

/** Palabras con significado de un nombre del catálogo. */
export const significativas = (nombre: string) =>
  separar(nombre)
    .map((p) => p.normal)
    .filter((n) => !esConector(n));

function singulares(palabra: string): string[] {
  const formas = [palabra];
  if (palabra.length > 3 && palabra.endsWith("s")) {
    formas.push(palabra.slice(0, -1));
  }
  if (palabra.length > 4 && palabra.endsWith("es")) {
    formas.push(palabra.slice(0, -2));
  }
  return formas;
}

const sinGenero = (palabra: string) => palabra.replace(/[oa]$/, "@");

/** Compara dos palabras: iguales, en plural o en otro género. */
export function cercania(a: string, b: string): Cercania | null {
  if (a === b) return 0;
  const deA = singulares(a);
  const deB = singulares(b);
  if (deA.some((x) => deB.includes(x))) return 1;
  const generoB = deB.map(sinGenero);
  return deA.some((x) => /[oa]$/.test(x) && generoB.includes(sinGenero(x)))
    ? 2
    : null;
}

/** Texto que queda sin las palabras usadas ni los conectores sueltos. */
export function sobrante(palabras: Palabra[], usadas: Set<number>): string {
  const sueltas = (p: Palabra) => esConector(p.normal) || RELLENO.has(p.normal);
  const tramos: Palabra[][] = [[]];
  palabras.forEach((p, i) => {
    if (usadas.has(i)) tramos.push([]);
    else tramos[tramos.length - 1].push(p);
  });
  return tramos
    .flatMap((tramo) => {
      const desde = tramo.findIndex((p) => !sueltas(p));
      const hasta = tramo.findLastIndex((p) => !sueltas(p));
      return desde < 0 ? [] : tramo.slice(desde, hasta + 1);
    })
    .map((p) => p.original)
    .join(" ");
}
