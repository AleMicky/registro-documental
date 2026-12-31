import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { useFormatosQuery } from "@/modules/catalogos/hooks/useFormatosArchivo";
import {
  type BuscarDocumentosFormValues,
  useConteosBusquedaQuery,
  useSitiosBusquedaQuery,
} from "@/modules/documentos";
import { buildBusquedaParams } from "../constants/busqueda.constants";
import { useFiltrosMetadatos } from "./useFiltrosMetadatos";

/** Filtros y opciones para la búsqueda aplicada, todos desde catálogos. */
export function useBusquedaOpciones(aplicada: BuscarDocumentosFormValues) {
  const tipos = useTiposDocumentalesQuery(true).data ?? [];
  const formatos = useFormatosQuery(true).data ?? [];
  const sitios = useSitiosBusquedaQuery().data ?? [];
  const conteos = useConteosBusquedaQuery(buildBusquedaParams(aplicada)).data;
  // Con un sitio elegido, solo los metadatos de su formulario.
  const metadatos = useFiltrosMetadatos(
    sitios
      .filter((s) => !aplicada.sitio || s.id === aplicada.sitio)
      .flatMap((s) => s.campos),
    aplicada.sitio || undefined,
  );

  return {
    /** Nombres para la tabla de resultados. */
    tipos: tipos.map((t) => ({ value: t.codigo, label: t.nombre })),
    sitios: sitios.map((s) => ({
      value: s.id,
      label: s.titulo,
      campos: s.campos,
    })),
    extensiones: formatos.map((f) => ({
      value: f.extension,
      label: f.extension,
      subtitle: f.categoria,
    })),
    metadatos,
    conteos,
  };
}

export type BusquedaOpciones = ReturnType<typeof useBusquedaOpciones>;
