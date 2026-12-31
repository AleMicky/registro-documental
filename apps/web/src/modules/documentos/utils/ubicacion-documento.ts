export interface UbicacionDocumento {
  siteId: string;
  /** Carpetas dentro de la biblioteca, de afuera hacia adentro. */
  carpetas: string[];
}

/** Sitio y carpetas de la ruta de un archivo; null si no está en un sitio. */
export function leerUbicacion(
  alfrescoPath: string | null,
): UbicacionDocumento | null {
  const match = /\/Sites\/([^/]+)\/documentLibrary\/(.*)$/.exec(
    alfrescoPath ?? "",
  );
  if (!match) return null;
  // El último tramo es el propio archivo.
  return { siteId: match[1], carpetas: match[2].split("/").slice(0, -1) };
}
