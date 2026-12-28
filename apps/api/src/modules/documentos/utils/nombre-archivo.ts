/** Longitud de la columna `documentos.nombre_archivo`. */
const LONGITUD_MAXIMA = 255;

function extensionDe(nombre: string): string {
  const punto = nombre.lastIndexOf('.');
  return punto > 0 ? nombre.slice(punto).trim().toLowerCase() : '';
}

/**
 * Arma el nombre físico del archivo a partir del título del documento,
 * reemplazando los caracteres que Alfresco no admite en `cm:name`.
 */
export function nombreArchivoDesdeTitulo(
  titulo: string,
  nombreOriginal: string,
): string {
  const extension = extensionDe(nombreOriginal);
  let base = titulo
    // eslint-disable-next-line no-control-regex
    .replace(/["*\\<>?/:|\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  if (extension && base.toLowerCase().endsWith(extension)) {
    base = base.slice(0, -extension.length);
  }
  base = base
    .slice(0, LONGITUD_MAXIMA - extension.length)
    .replace(/[. ]+$/, '');

  return base ? `${base}${extension}` : nombreOriginal;
}
