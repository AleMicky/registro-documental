import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import { useConteosBusquedaQuery } from "@/modules/documentos";
import { interpretarBusqueda, type Termino } from "../utils/interpretar-busqueda";
import type { BusquedaOpciones } from "./useBusquedaOpciones";

const PREFIJO = "metadatos.";
/**
 * Solo clasificación. Las listas (palabras clave, proyectos) se buscan mejor
 * como texto, que además mira dentro del archivo.
 */
const TIPOS_CLASIFICACION = ["SELECCION", "SELECT_CATALOGO"];

/** Pasa a filtros lo escrito que coincide con los catálogos; null si nada. */
export function useInterpretarBusqueda({
  metadatos,
  sitios,
  extensiones,
}: BusquedaOpciones) {
  // Sin filtros: un valor que ningún documento usa no debe reconocerse.
  const conteos = useConteosBusquedaQuery({}).data;

  return (
    values: BuscarDocumentosFormValues,
  ): BuscarDocumentosFormValues | null => {
    const campos = metadatos.filter((m) => m.enFormulario);
    const terminos: Termino[] = [
      ...campos
        .filter((m) => TIPOS_CLASIFICACION.includes(m.tipoControl))
        .flatMap((m) =>
          (m.options ?? [])
            .filter((o) => conteos?.metadatos[m.clave]?.[o.value.toUpperCase()])
            .map((o) => ({
              filtro: PREFIJO + m.clave,
              valor: o.value,
              nombres: o.nombres ?? [o.label],
            })),
        ),
      ...extensiones.map((e) => ({
        filtro: "extension",
        valor: e.value,
        nombres: [e.value],
      })),
      ...(sitios.length > 1 ? sitios : []).map((s) => ({
        filtro: "sitio",
        valor: s.value,
        nombres: [s.label],
      })),
    ];
    const fecha = campos.find((m) => m.tipoControl === "FECHA");
    const leida = interpretarBusqueda(values.q, {
      terminos,
      etiquetas: {
        ...Object.fromEntries(campos.map((m) => [PREFIJO + m.clave, m.label])),
        extension: "Extensión del archivo",
        sitio: "Sitio",
      },
      filtroFecha: fecha && PREFIJO + fecha.clave,
      unicos: ["sitio"],
    });
    if (!leida) return null;

    const { extension = values.extension } = leida.filtros;
    const sitio = leida.filtros.sitio?.[0] ?? values.sitio;
    const permitidos = sitios.find((s) => s.value === sitio)?.campos;
    const reconocidos = Object.entries(leida.filtros)
      .filter(([filtro]) => filtro.startsWith(PREFIJO))
      .map(([filtro, valores]): [string, string[]] => [
        filtro.slice(PREFIJO.length),
        valores,
      ]);
    return {
      q: leida.resto,
      sitio,
      extension,
      // Lo último que se escribe manda sobre el filtro que ya hubiera.
      metadatos: Object.fromEntries(
        [...Object.entries(values.metadatos), ...reconocidos].filter(
          ([clave]) => !permitidos || permitidos.includes(clave),
        ),
      ),
    };
  };
}
