import type { AlfrescoPagination } from "./common.types";

export type AlfrescoSiteVisibility = "PUBLIC" | "MODERATED" | "PRIVATE";

export type AlfrescoSiteRole =
  | "SiteManager"
  | "SiteCollaborator"
  | "SiteContributor"
  | "SiteConsumer";

export interface RepositorioSitio {
  id: string;
  guid?: string;
  title: string;
  description?: string;
  visibility: AlfrescoSiteVisibility | string;
  role?: string;
  documentLibraryId: string | null;
}

export interface RepositorioSitioList {
  items: RepositorioSitio[];
  pagination: AlfrescoPagination;
}

export interface RepositorioSiteGroupMember {
  id: string;
  displayName: string;
  role: AlfrescoSiteRole | string;
}

export interface RepositorioSitePersonMember {
  id: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  enabled?: boolean;
  role: AlfrescoSiteRole | string;
}

export interface RepositorioSitioDetalle {
  site: RepositorioSitio;
  groupMembers: RepositorioSiteGroupMember[];
  personMembers: RepositorioSitePersonMember[];
}

export interface CreateSitioPayload {
  id?: string;
  title: string;
  description?: string;
  visibility: AlfrescoSiteVisibility;
}

export interface UpdateSitioPayload {
  title?: string;
  description?: string;
  visibility?: AlfrescoSiteVisibility;
}

export const SITE_ROLE_LABELS: Record<string, string> = {
  SiteManager: "Administrador de sitio",
  SiteCollaborator: "Colaborador (lee, sube y edita)",
  SiteContributor: "Colaborador básico (lee y sube)",
  SiteConsumer: "Solo lectura",
};

export const VISIBILITY_LABELS: Record<string, string> = {
  PRIVATE: "Privado",
  MODERATED: "Moderado",
  PUBLIC: "Público",
};
