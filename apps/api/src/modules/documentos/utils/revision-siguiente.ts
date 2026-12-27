export interface FormatoRevisionSitio {
  prefijo: string;
  digitos: number;
}

/**
 * Siguiente revisión con el formato del sitio. Solo conserva el número de la
 * actual, así sigue valiendo si el sitio cambió de prefijo. Null sin número.
 */
export function siguienteRevision(
  actual: string,
  { prefijo, digitos }: FormatoRevisionSitio,
): string | null {
  const numero = actual.match(/\d+$/)?.[0];
  if (numero === undefined) return null;
  return `${prefijo}${String(Number(numero) + 1).padStart(digitos, '0')}`;
}

/**
 * Cambia la revisión donde está en el código, respetando posición y separador.
 * Si el formato no la incluye, el código queda igual.
 */
export function codigoConRevision(
  codigo: string,
  actual: string,
  siguiente: string,
): string {
  const inicio = codigo.lastIndexOf(actual);
  if (inicio < 0) return codigo;
  return codigo.slice(0, inicio) + siguiente + codigo.slice(inicio + actual.length);
}
