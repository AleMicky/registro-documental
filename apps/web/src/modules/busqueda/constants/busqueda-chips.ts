import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import { comoLista } from "../utils/valores-filtro";

export interface ActiveFilterChip {
  key: string;
  label: string;
  value: string;
  /** Valores del formulario sin este filtro. */
  sinFiltro: BuscarDocumentosFormValues;
}

/** Nombre y valor legibles de un metadato, según el catálogo. */
export type EtiquetaMetadato = (
  clave: string,
  valor: string,
) => { label: string; value: string };

export function buildActiveFilterChips(
  values: BuscarDocumentosFormValues,
  etiquetaMetadato: EtiquetaMetadato,
  nombreSitio: (id: string) => string,
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  if (values.q) {
    chips.push({
      key: "q",
      label: "Texto",
      value: values.q,
      sinFiltro: { ...values, q: "" },
    });
  }
  if (values.sitio) {
    chips.push({
      key: "sitio",
      label: "Sitio",
      value: nombreSitio(values.sitio),
      sinFiltro: { ...values, sitio: "" },
    });
  }
  for (const valor of values.extension) {
    chips.push({
      key: `extension.${valor}`,
      label: "Extensión",
      value: valor,
      sinFiltro: {
        ...values,
        extension: values.extension.filter((v) => v !== valor),
      },
    });
  }
  for (const [clave, elegidos] of Object.entries(values.metadatos)) {
    const valores = comoLista(elegidos);
    for (const valor of valores) {
      chips.push({
        key: `metadatos.${clave}.${valor}`,
        ...etiquetaMetadato(clave, valor),
        sinFiltro: {
          ...values,
          metadatos: {
            ...values.metadatos,
            [clave]: valores.filter((v) => v !== valor),
          },
        },
      });
    }
  }
  return chips;
}
