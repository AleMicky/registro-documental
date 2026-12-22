export const catalogosKeys = {
  tipos: (soloActivos = false) => ["catalogos", "tipos", soloActivos] as const,
  retencionAlertas: ["catalogos", "retencion", "alertas"] as const,
  plantillas: (soloActivos = false) =>
    ["catalogos", "plantillas", soloActivos] as const,
};
