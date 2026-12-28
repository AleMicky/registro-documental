import type { BuscarDocumentosFormValues } from "@/modules/documentos";

export interface ActiveFilterChip {
  key: keyof BuscarDocumentosFormValues;
  label: string;
  value: string;
}

/** Traducen el valor guardado (código o id) a lo que lee el usuario. */
export type EtiquetasFiltro = Partial<
  Record<keyof BuscarDocumentosFormValues, (valor: string) => string>
>;

const ETIQUETAS_CAMPO: Record<keyof BuscarDocumentosFormValues, string> = {
  q: "Texto",
  tipoDocumental: "Tipo",
  especialidadCodigo: "Especialidad",
  etapaCodigo: "Etapa",
  confidencialidad: "Confidencialidad",
  estado: "Estado",
  expedienteId: "Proyecto",
  palabraClave: "Palabra clave",
  soloVigentes: "Vigencia",
  revision: "Revisión",
  fechaDesde: "Desde",
  fechaHasta: "Hasta",
};

export function buildActiveFilterChips(
  values: BuscarDocumentosFormValues,
  defaults: BuscarDocumentosFormValues,
  etiquetas: EtiquetasFiltro,
): ActiveFilterChip[] {
  return (Object.keys(ETIQUETAS_CAMPO) as (keyof BuscarDocumentosFormValues)[])
    .filter((key) => values[key] !== defaults[key])
    .map((key) => {
      const valor = String(values[key]);
      return {
        key,
        label: ETIQUETAS_CAMPO[key],
        value:
          key === "soloVigentes"
            ? "Solo vigentes"
            : (etiquetas[key]?.(valor) ?? valor),
      };
    });
}
