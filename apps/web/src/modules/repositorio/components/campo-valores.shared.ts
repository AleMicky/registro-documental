import type { ComponentType } from "react";
import {
  type CatCampoDocumentoItem,
  NivelesConfidencialidadTab,
  TiposDocumentalesTab,
} from "@/modules/catalogos";

/** Catálogos cuyos valores se administran desde los metadatos del sitio. */
export const CATALOGOS_ADMINISTRABLES: Record<
  string,
  ComponentType<{ siteId: string }>
> = {
  "tipos-documentales": TiposDocumentalesTab,
  "niveles-confidencialidad": NivelesConfidencialidadTab,
};

/** Catálogos comunes: sus cambios se ven en todos los sitios. */
export const CATALOGOS_GENERALES = new Set(["niveles-confidencialidad"]);

export function tieneValores(campo: CatCampoDocumentoItem): boolean {
  return (
    campo.tipoControl.startsWith("SELECCION") ||
    (campo.catalogoFuente ?? "") in CATALOGOS_ADMINISTRABLES
  );
}
