export const SEGURIDAD_KEYS = {
  all: ["seguridad"] as const,
  miAcceso: ["seguridad", "mi-acceso"] as const,
  miTwoFactor: ["seguridad", "mi-2fa"] as const,
  health: ["seguridad", "health"] as const,
  usuarios: ["seguridad", "usuarios"] as const,
  usuarioDetalle: (id: string) => ["seguridad", "usuarios", id] as const,
  usuarioTwoFactor: (id: string) =>
    ["seguridad", "usuarios", id, "2fa"] as const,
  roles: ["seguridad", "roles"] as const,
  rolDetalle: (name: string) => ["seguridad", "roles", name] as const,
  grupos: ["seguridad", "grupos"] as const,
  grupoDetalle: (id: string) => ["seguridad", "grupos", id] as const,
  alfrescoImportPreview: ["seguridad", "alfresco", "usuarios"] as const,
  reconciliacion: ["seguridad", "reconciliacion"] as const,
};
