/** Igual que en la API: cambios de tipo admitidos. */
const FAMILIAS = [
  ["TEXTO", "TEXTAREA", "SELECCION", "SELECT_CATALOGO"],
  ["LISTA", "SELECCION_MULTIPLE"],
  ["SELECCION", "SELECCION_MULTIPLE"],
];

export function tipoControlCompatible(actual: string, nuevo: string): boolean {
  return (
    actual === nuevo ||
    FAMILIAS.some((f) => f.includes(actual) && f.includes(nuevo))
  );
}
