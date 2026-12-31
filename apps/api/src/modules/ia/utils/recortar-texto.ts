const PARTE_INICIAL = 0.75;
const OMITIDO = '\n[...]\n';

/** Conserva inicio y final, donde suelen estar la carátula y las firmas. */
export function recortarTexto(
  texto: string,
  maximo: number,
): { texto: string; recortado: boolean } {
  const limpio = texto
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
  if (limpio.length <= maximo) return { texto: limpio, recortado: false };

  const inicio = Math.floor(maximo * PARTE_INICIAL);
  const final = maximo - inicio;
  return {
    texto: limpio.slice(0, inicio) + OMITIDO + limpio.slice(-final),
    recortado: true,
  };
}
