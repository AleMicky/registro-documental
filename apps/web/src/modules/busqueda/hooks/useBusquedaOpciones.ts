import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { useFormatosQuery } from "@/modules/catalogos/hooks/useFormatosArchivo";
import { useFiltrosMetadatos } from "./useFiltrosMetadatos";

/** Filtros y opciones de la búsqueda, todos desde catálogos. */
export function useBusquedaOpciones() {
  const tipos = useTiposDocumentalesQuery(true).data ?? [];
  const formatos = useFormatosQuery(true).data ?? [];
  const metadatos = useFiltrosMetadatos();

  return {
    /** Nombres para la tabla de resultados. */
    tipos: tipos.map((t) => ({ value: t.codigo, label: t.nombre })),
    extensiones: formatos.map((f) => ({
      value: f.extension,
      label: f.extension,
      subtitle: f.categoria,
    })),
    metadatos,
  };
}

export type BusquedaOpciones = ReturnType<typeof useBusquedaOpciones>;
