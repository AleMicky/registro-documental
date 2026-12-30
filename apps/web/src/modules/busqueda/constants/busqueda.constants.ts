import {
  type BuscarDocumentosFormValues,
  type BuscarDocumentosParams,
} from "@/modules/documentos";
import { comoLista } from "../utils/valores-filtro";

export const DEFAULT_BUSQUEDA_FORM_VALUES: BuscarDocumentosFormValues = {
  q: "",
  sitio: "",
  extension: [],
  metadatos: {},
};

export function buildBusquedaParams(
  values: BuscarDocumentosFormValues,
): BuscarDocumentosParams {
  const metadatos = Object.entries(values.metadatos)
    .map(([clave, valor]) => [clave, comoLista(valor).map((v) => v.trim())])
    .filter(([, valores]) => valores.length)
    .map(([clave, valores]) => [
      clave,
      valores.length === 1 ? valores[0] : valores,
    ]);

  return {
    q: values.q.trim() || undefined,
    sitio: values.sitio || undefined,
    extension: values.extension.join(",") || undefined,
    metadatos: metadatos.length
      ? JSON.stringify(Object.fromEntries(metadatos))
      : undefined,
  };
}
