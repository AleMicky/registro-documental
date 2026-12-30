import {
  type BuscarDocumentosFormValues,
  type BuscarDocumentosParams,
} from "@/modules/documentos";

export const DEFAULT_BUSQUEDA_FORM_VALUES: BuscarDocumentosFormValues = {
  q: "",
  sitio: "",
  extension: "",
  metadatos: {},
};

export function buildBusquedaParams(
  values: BuscarDocumentosFormValues,
): BuscarDocumentosParams {
  const metadatos = Object.entries(values.metadatos)
    .map(([clave, valor]) => [clave, (valor ?? "").trim()])
    .filter(([, valor]) => valor);

  return {
    q: values.q.trim() || undefined,
    sitio: values.sitio || undefined,
    extension: values.extension || undefined,
    metadatos: metadatos.length
      ? JSON.stringify(Object.fromEntries(metadatos))
      : undefined,
  };
}
