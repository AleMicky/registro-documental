export interface Ubicacion {
  /** null si el archivo está fuera de los sitios. */
  sitioId: string | null;
  carpetas: string[];
}

/** Separa sitio y carpetas de una ruta de Alfresco que termina en el archivo. */
export function leerUbicacion(ruta: string | null): Ubicacion | null {
  const partes = ruta?.split("/").filter(Boolean).slice(0, -1) ?? [];
  if (!partes.length) return null;
  // /<raíz>/Sites/<sitio>/<biblioteca>/<carpetas…>
  if (partes[1] === "Sites" && partes[2]) {
    return { sitioId: partes[2], carpetas: partes.slice(4) };
  }
  return { sitioId: null, carpetas: partes.slice(1) };
}
