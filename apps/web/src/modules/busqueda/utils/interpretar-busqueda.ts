import { interpretarFecha } from "./interpretar-fecha";
import {
  type Cercania,
  cercania,
  esConector,
  normalizar,
  type Palabra,
  separar,
  significativas,
  sobrante,
} from "./palabras";

/** Un valor por el que se puede filtrar y cómo se le nombra. */
export interface Termino {
  /** "sitio", "extension" o `metadatos.<clave>`. */
  filtro: string;
  valor: string;
  /** Nombre y sinónimos del catálogo. */
  nombres: string[];
}

export interface Vocabulario {
  terminos: Termino[];
  /** Nombre visible de cada filtro: "tipo documental acta" lo incluye. */
  etiquetas: Record<string, string>;
  /** Filtro que recibe las fechas. */
  filtroFecha?: string;
  /** Filtros que admiten un solo valor. */
  unicos?: string[];
}

export interface Interpretacion {
  filtros: Record<string, string[]>;
  /** Lo no reconocido, que se busca como texto. */
  resto: string;
}

interface Coincidencia {
  filtro: string;
  valor: string;
  fin: number;
  largo: number;
  cercania: Cercania;
}

/** Lo escrito entre comillas se busca tal cual. */
const FRASES = /"[^"]+"|“[^”]+”|«[^»]+»/gu;

/** Los códigos cortos ("CON", "PRE") se confunden con palabras corrientes. */
const esCodigo = ({ original, normal }: Palabra, valor: string) =>
  normal === normalizar(valor) &&
  (/\d/.test(valor) || original.includes(valor.toUpperCase()));

function comparar(
  palabras: Palabra[],
  i: number,
  nombre: string[],
): Pick<Coincidencia, "fin" | "largo" | "cercania"> | null {
  let peor: Cercania = 0;
  let j = i;
  for (const esperada of nombre) {
    while (j > i && palabras[j] && esConector(palabras[j].normal)) j++;
    const c = palabras[j] ? cercania(palabras[j].normal, esperada) : null;
    if (c === null) return null;
    if (c > peor) peor = c;
    j++;
  }
  return { fin: j, largo: nombre.length, cercania: peor };
}

/** Inicio de la etiqueta del filtro si está escrita justo antes de `i`. */
function inicioConEtiqueta(
  palabras: Palabra[],
  i: number,
  etiqueta: string,
): number {
  const nombre = significativas(etiqueta);
  for (let inicio = Math.max(0, i - 6); inicio < i; inicio++) {
    if (esConector(palabras[inicio].normal)) continue;
    const previas = palabras
      .slice(inicio, i)
      .map((p) => p.normal)
      .filter((n) => !esConector(n));
    // Vale el comienzo: "tipo" por "tipo documental".
    if (
      previas.length <= nombre.length &&
      previas.every((n, k) => cercania(n, nombre[k]) !== null)
    ) {
      return inicio;
    }
  }
  return i;
}

/**
 * Convierte "actas públicas pdf 2026" en filtros usando solo los nombres del
 * catálogo. Si una palabra admite dos lecturas, se deja como texto.
 */
export function interpretarBusqueda(
  texto: string,
  { terminos, etiquetas, filtroFecha, unicos = [] }: Vocabulario,
  hoy = new Date(),
): Interpretacion | null {
  const frases = texto.match(FRASES) ?? [];
  const palabras = separar(texto.replace(FRASES, " "));
  const halladas: { filtro: string; valor: string; de: number; a: number }[] =
    [];
  const anotar = (filtro: string, valor: string, i: number, a: number) =>
    halladas.push({
      filtro,
      valor,
      de: inicioConEtiqueta(palabras, i, etiquetas[filtro] ?? ""),
      a,
    });

  const fecha = filtroFecha ? interpretarFecha(palabras, hoy) : null;
  if (filtroFecha && fecha) {
    anotar(filtroFecha, fecha.valor, fecha.inicio, fecha.fin);
  }

  const nombrados = terminos.map((t) => ({
    ...t,
    nombres: t.nombres.map(significativas).filter((n) => n.length),
  }));
  for (let i = 0; i < palabras.length; ) {
    if (fecha && i >= fecha.inicio && i < fecha.fin) {
      i = fecha.fin;
      continue;
    }
    if (esConector(palabras[i].normal)) {
      i++;
      continue;
    }
    const posibles = nombrados.flatMap(({ filtro, valor, nombres }) => {
      const lecturas: Coincidencia[] = nombres.flatMap((nombre) => {
        const c = comparar(palabras, i, nombre);
        return c ? [{ filtro, valor, ...c }] : [];
      });
      if (esCodigo(palabras[i], valor)) {
        lecturas.push({ filtro, valor, fin: i + 1, largo: 1, cercania: 0 });
      }
      return lecturas;
    });
    const largo = Math.max(...posibles.map((c) => c.largo));
    const largas = posibles.filter((c) => c.largo === largo);
    const cerca = Math.min(...largas.map((c) => c.cercania));
    let mejores = largas.filter((c) => c.cercania === cerca);
    const nombradas = mejores.filter(
      (c) => inicioConEtiqueta(palabras, i, etiquetas[c.filtro] ?? "") < i,
    );
    if (nombradas.length) mejores = nombradas;

    const lecturas = new Set(mejores.map((c) => `${c.filtro}=${c.valor}`));
    if (lecturas.size === 1) {
      anotar(mejores[0].filtro, mejores[0].valor, i, mejores[0].fin);
    }
    i = mejores[0]?.fin ?? i + 1;
  }

  // Dos valores donde solo cabe uno: no se elige por el usuario.
  const claras = halladas.filter(
    (h) =>
      !unicos.includes(h.filtro) ||
      halladas.every((o) => o.filtro !== h.filtro || o.valor === h.valor),
  );
  if (!claras.length) return null;

  const usadas = new Set<number>();
  const filtros: Record<string, string[]> = {};
  for (const { filtro, valor, de, a } of claras) {
    for (let k = de; k < a; k++) usadas.add(k);
    filtros[filtro] = [...new Set([...(filtros[filtro] ?? []), valor])];
  }
  return {
    filtros,
    resto: [sobrante(palabras, usadas), ...frases].filter(Boolean).join(" "),
  };
}
