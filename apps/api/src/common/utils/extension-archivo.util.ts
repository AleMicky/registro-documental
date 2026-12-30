/** Extensión en mayúsculas y sin punto ("PDF"), o null si no tiene. */
export function extensionDeArchivo(nombre: string): string | null {
  const limpio = nombre.trim();
  const punto = limpio.lastIndexOf('.');
  if (punto <= 0 || punto === limpio.length - 1) return null;
  return limpio.slice(punto + 1).toUpperCase().slice(0, 20);
}
