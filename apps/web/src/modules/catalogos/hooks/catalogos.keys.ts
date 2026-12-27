export const catalogosKeys = {
  tipos: (soloActivos = false, siteId?: string) =>
    ["catalogos", "tipos", soloActivos, siteId ?? "all"] as const,
  retencionAlertas: ["catalogos", "retencion", "alertas"] as const,
  plantillas: (soloActivos = false) =>
    ["catalogos", "plantillas", soloActivos] as const,
};

export const seccionesCampoKeys = {
  all: ["catalogos", "secciones-campo"] as const,
  list: (siteId: string) => [...seccionesCampoKeys.all, siteId] as const,
};
