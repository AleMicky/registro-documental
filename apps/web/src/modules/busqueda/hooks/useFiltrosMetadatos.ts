import {
  type CatCampoDocumentoItem,
  useCamposDocumentoQuery,
} from "@/modules/catalogos";
import { useTodasLasOpcionesQuery } from "@/modules/catalogos/hooks/useCampoOpciones";
import {
  useValoresMetadatosQueries,
} from "@/modules/documentos";
import { useCatalogOptions } from "@/modules/documentos/hooks/useCatalogOptions";

const OPCIONES_BOOLEANO = [
  { value: "true", label: "Sí" },
  { value: "false", label: "No" },
];

export interface OpcionFiltro {
  value: string;
  label: string;
  /** Texto adicional por el que también se encuentra (p. ej. sinónimos). */
  keywords?: string;
  /** Cómo se le llama al escribirlo en el buscador: nombre y sinónimos. */
  nombres?: string[];
}

/** "Carta / Nota (heredado)" → "Carta", "Nota". */
const nombresDe = (nombre: string) =>
  nombre.replace(/\(.*?\)/g, " ").split("/");

/** Un sitio puede definir el mismo código que el catálogo común. */
const sinRepetir = <T extends { value: string }>(opciones: T[]): T[] => [
  ...new Map(opciones.map((o) => [o.value, o])).values(),
];

export interface FiltroMetadato {
  clave: string;
  label: string;
  grupo: string;
  tipoControl: string;
  /** El formulario del documento lo pide: se ofrece como filtro. */
  enFormulario: boolean;
  /** null = el valor se escribe; con lista, se elige. */
  options: OpcionFiltro[] | null;
}

/**
 * Metadatos del catálogo, marcando los que usa el formulario del documento. El
 * resto solo sirve para nombrar filtros que llegan en un enlace.
 */
export function useFiltrosMetadatos(
  camposFormulario: string[],
  /** Con un sitio, solo sus valores y los comunes a todos. */
  sitio?: string,
): FiltroMetadato[] {
  const campos = useCamposDocumentoQuery(true, true, "DOCUMENTO").data ?? [];
  const enFormulario = new Set(camposFormulario);
  const { opciones = [], atributos = [] } =
    useTodasLasOpcionesQuery().data ?? {};
  const catalogos = useCatalogOptions(true, sitio);
  const enUso = useValoresMetadatosQueries(
    campos
      .filter((c) => c.tipoControl === "LISTA" && enFormulario.has(c.clave))
      .map((c) => c.clave),
  );

  const opcionesDe = (campo: CatCampoDocumentoItem): OpcionFiltro[] | null => {
    switch (campo.tipoControl) {
      case "BOOLEANO":
        return OPCIONES_BOOLEANO;
      case "SELECT_CATALOGO":
        return sinRepetir(catalogos[campo.catalogoFuente ?? ""] ?? []).map((o) => ({
          ...o,
          nombres: [
            ...nombresDe(o.label.replace(`${o.value} — `, "")),
            ...(o.keywords ?? "").split(","),
          ],
        }));
      case "LISTA":
        return (enUso[campo.clave] ?? []).map((v) => ({ value: v, label: v }));
      case "SELECCION":
      case "SELECCION_MULTIPLE": {
        const sinonimos = atributos.find(
          (a) => a.campoId === campo.id && a.etiqueta === "Sinónimos",
        );
        const propias = opciones.filter(
          (o) =>
            o.campoId === campo.id &&
            (!sitio || !o.siteId || o.siteId === sitio),
        );
        // Varios sitios pueden definir el mismo código.
        const unicas = new Map(propias.map((o) => [o.codigo, o]));
        return [...unicas.values()].map((o) => ({
          value: o.codigo,
          label: o.codigo === o.valor ? o.valor : `${o.codigo} — ${o.valor}`,
          keywords: Object.values(o.atributos).join(" "),
          nombres: [
            ...nombresDe(o.valor),
            ...(o.atributos[sinonimos?.id ?? ""] ?? "").split(","),
          ],
        }));
      }
      default:
        return null;
    }
  };

  const repetida = (campo: CatCampoDocumentoItem) =>
    campos.some(
      (c) =>
        c.id !== campo.id &&
        c.etiqueta === campo.etiqueta &&
        enFormulario.has(c.clave),
    );

  return campos.map((c) => ({
    clave: c.clave,
    // Dos sitios pueden llamar igual a campos distintos.
    label: c.siteId && repetida(c) ? `${c.etiqueta} (${c.siteId})` : c.etiqueta,
    grupo: c.grupo,
    enFormulario: enFormulario.has(c.clave),
    tipoControl: c.tipoControl,
    options: opcionesDe(c),
  }));
}
