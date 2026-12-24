import {
  type CatCampoDocumentoItem,
  TiposDocumentalesTab,
} from "@/modules/catalogos";

/** Campos cuyos valores salen de un catálogo administrable por sitio. */
export const CATALOGOS_DE_SITIO = {
  "tipos-documentales": TiposDocumentalesTab,
};

export function tieneValores(campo: CatCampoDocumentoItem): boolean {
  return (
    campo.tipoControl.startsWith("SELECCION") ||
    (campo.catalogoFuente ?? "") in CATALOGOS_DE_SITIO
  );
}
