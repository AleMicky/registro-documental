import type { PreviewCorrelativoParams } from "../types/correlativos.types";
import type { ListMetadatosCamposParams } from "../types/metadatos.types";

export const catalogosKeys = {
  tipos: (soloActivos = false) => ["catalogos", "tipos", soloActivos] as const,
  retencionAlertas: ["catalogos", "retencion", "alertas"] as const,
  plantillas: (soloActivos = false) =>
    ["catalogos", "plantillas", soloActivos] as const,
  metadatos: (params: ListMetadatosCamposParams = {}) =>
    ["catalogos", "metadatos", params] as const,
  correlativos: ["catalogos", "correlativos"] as const,
  correlativoPreview: (params: PreviewCorrelativoParams) =>
    ["catalogos", "correlativos", "preview", params] as const,
};
