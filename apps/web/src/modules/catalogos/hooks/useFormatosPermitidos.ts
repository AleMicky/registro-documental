import { useFormatosQuery } from "./useFormatosArchivo";

/** Formatos activos del catálogo, para los selectores de archivo. */
export function useFormatosPermitidos() {
  const { data } = useFormatosQuery(true);
  const extensiones = data?.map((f) => f.extension.toUpperCase());

  return {
    /** Atributo `accept` del selector. */
    accept: extensiones?.map((e) => `.${e.toLowerCase()}`).join(","),
    /** Motivo por el que no se admite el archivo; null si se admite. */
    motivoRechazo: (nombre: string): string | null => {
      // Sin catálogo todavía, decide la API.
      if (!extensiones) return null;
      const extension = /^.+\.([^.]+)$/.exec(nombre.trim())?.[1].toUpperCase();
      if (!extension) return "El archivo no tiene extensión.";
      return extensiones.includes(extension)
        ? null
        : `El formato "${extension}" no está habilitado en el catálogo de formatos.`;
    },
  };
}
