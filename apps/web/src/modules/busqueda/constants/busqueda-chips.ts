import type { BuscarDocumentosFormValues } from "@/modules/documentos";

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
  if (values.extension) {
    chips.push({
      key: "extension",
      label: "Extensión",
      value: values.extension,
      sinFiltro: { ...values, extension: "" },
    });
  }
  for (const [clave, valor] of Object.entries(values.metadatos)) {
    if (!valor) continue;
    const { [clave]: _quitado, ...metadatos } = values.metadatos;
    chips.push({
      key: `metadatos.${clave}`,
      ...etiquetaMetadato(clave, valor),
      sinFiltro: { ...values, metadatos },
    });
  }
  return chips;
}
