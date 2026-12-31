import type { SegmentoTexto } from '../types/documentos.types';

/** Caracteres de uso privado: no aparecen en el texto de un documento. */
export const MARCA_INICIO = '\uE000';
export const MARCA_FIN = '\uE001';

/**
 * Convierte los fragmentos de Alfresco en tramos de texto plano. Se envían así,
 * y no como HTML, porque el contenido del archivo no es de confianza.
 */
export function aSegmentos(fragmentos: string[]): SegmentoTexto[] {
  const texto = fragmentos
    .map((f) => f.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' … ');
  if (!texto.includes(MARCA_INICIO)) return [];
  return texto
    .split(MARCA_INICIO)
    .flatMap((tramo, i) => {
      if (i === 0) return [{ texto: tramo, resaltado: false }];
      const [dentro, ...fuera] = tramo.split(MARCA_FIN);
      return [
        { texto: dentro, resaltado: true },
        { texto: fuera.join(''), resaltado: false },
      ];
    })
    .filter((s) => s.texto);
}
