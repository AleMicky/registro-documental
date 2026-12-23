import type { RepositorioAutoridadesResponse } from "@/modules/repositorio/types/autoridades.types";
import type {
  AlfrescoSiteRole,
  RepositorioSitio,
} from "@/modules/repositorio/types/sitios.types";

export interface SitioMiembrosPanelProps {
  sitio: RepositorioSitio;
  autoridades: RepositorioAutoridadesResponse | undefined;
}

export const SITE_ROLE_META: Record<
  AlfrescoSiteRole,
  { short: string; help: string; dotClass: string }
> = {
  SiteManager: {
    short: "Administrador",
    help: "Control total del sitio: miembros, carpetas, permisos y borrado de cualquier archivo.",
    dotClass: "bg-primary",
  },
  SiteCollaborator: {
    short: "Colaborador",
    help: "Puede ver, subir y editar cualquier documento del sitio (no borra archivos ajenos).",
    dotClass: "bg-emerald-500",
  },
  SiteContributor: {
    short: "Contribuidor",
    help: "Puede ver documentos y subir nuevos archivos (solo edita o borra los suyos).",
    dotClass: "bg-sky-500",
  },
  SiteConsumer: {
    short: "Lector",
    help: "Solo consulta y descarga de documentos del sitio.",
    dotClass: "bg-muted-foreground/60",
  },
};

export const SITE_ROLE_OPTIONS: AlfrescoSiteRole[] = [
  "SiteManager",
  "SiteCollaborator",
  "SiteContributor",
  "SiteConsumer",
];

export function getInitials(displayName: string, fallbackId: string): string {
  const clean = displayName.trim();
  if (clean) {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }
  return fallbackId.slice(0, 2).toUpperCase();
}
