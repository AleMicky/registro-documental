export const ALFRESCO_SITE_ROLE_LABELS: Record<string, string> = {
  SiteManager: "Gestor",
  SiteCollaborator: "Colaborador",
  SiteContributor: "Contribuidor",
  SiteConsumer: "Lector",
};

export function formatAlfrescoSiteRole(role?: string | null): string {
  if (!role) return "Sin rol";
  return ALFRESCO_SITE_ROLE_LABELS[role] ?? role;
}

