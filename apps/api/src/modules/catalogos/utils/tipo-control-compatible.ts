/** Cambios de tipo admitidos; el resto alteraría los datos registrados. */
const FAMILIAS = [
  ['TEXTO', 'TEXTAREA', 'SELECCION', 'SELECT_CATALOGO'],
  ['LISTA', 'SELECCION_MULTIPLE'],
  ['SELECCION', 'SELECCION_MULTIPLE'],
];

export function tipoControlCompatible(actual: string, nuevo: string): boolean {
  return (
    actual === nuevo ||
    FAMILIAS.some((f) => f.includes(actual) && f.includes(nuevo))
  );
}

export const TIPOS_MULTIPLES = FAMILIAS[1];

/** Guardan varios valores: no sirven como parte de un código. */
export const esMultiple = (tipo: string) => TIPOS_MULTIPLES.includes(tipo);

/**
 * Alfresco no convierte una propiedad de un valor en una de varios: al pasar a
 * múltiple se necesita una propiedad nueva. Al revés sirve la misma.
 */
export function propiedadTrasCambio(
  propiedad: string,
  actual: string,
  nuevo: string,
): string {
  return !esMultiple(actual) && esMultiple(nuevo) && !propiedad.endsWith('Multi')
    ? `${propiedad}Multi`
    : propiedad;
}
