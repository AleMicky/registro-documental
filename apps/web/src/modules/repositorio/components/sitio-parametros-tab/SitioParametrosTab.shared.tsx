import type { SitioConfigDetalle } from "@/modules/repositorio/types/sitio-config.types";

export const GLOBAL_SCHEME_VALUE = "__GLOBAL__";

export interface SitioParametrosTabProps {
  siteId: string;
  detalle: SitioConfigDetalle;
}
