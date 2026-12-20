export type AlfrescoSiteVisibility = "PUBLIC" | "MODERATED" | "PRIVATE";

export type AlfrescoSiteRole =
  | "SiteManager"
  | "SiteCollaborator"
  | "SiteContributor"
  | "SiteConsumer";

export type AlfrescoNodeRole =
  | "Coordinator"
  | "Collaborator"
  | "Contributor"
  | "Editor"
  | "Consumer";

export interface AlfrescoPagination {
  count: number;
  hasMoreItems: boolean;
  totalItems?: number;
  skipCount: number;
  maxItems: number;
}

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

export interface RepoNodeItem {
  id: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  createdAt?: string;
  modifiedAt?: string;
  path?: {
    name?: string;
  };
  properties?: Record<string, unknown>;
}

export interface RepoNodeList {
  items: RepoNodeItem[];
  pagination: AlfrescoPagination;
}

export interface NodePermissionEntry {
  authorityId: string;
  name: string;
  accessStatus: "ALLOWED" | "DENIED";
}

export interface NodePermissionsDetail {
  nodeId: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  path: string | null;
  isInheritanceEnabled: boolean;
  inherited: NodePermissionEntry[];
  locallySet: NodePermissionEntry[];
  settable: string[];
}

export interface UpdateNodePermissionsPayload {
  isInheritanceEnabled?: boolean;
  locallySet?: NodePermissionEntry[];
}

export interface RepositorioGroupAuthority {
  id: string;
  displayName: string;
  isRoot?: boolean;
}

export interface RepositorioUserAuthority {
  id: string;
  firstName: string;
  lastName?: string;
  displayName?: string;
  email?: string;
  enabled?: boolean;
}

export interface RepositorioAutoridadesResponse {
  groups: RepositorioGroupAuthority[];
  users: RepositorioUserAuthority[];
}

export interface DeletedNodeItem {
  id: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  archivedAt?: string;
  archivedByUser?: {
    id: string;
    displayName: string;
  };
  content?: {
    mimeType: string;
    sizeInBytes: number;
  };
  path?: {
    name?: string;
  };
}

export interface DeletedNodeList {
  items: DeletedNodeItem[];
  pagination: AlfrescoPagination;
}

export interface SistemaServiceHealth {
  name: string;
  status: "up" | "down" | "degraded";
  latencyMs: number;
  message: string;
}

export interface RepositorioSistemaEstadoResponse {
  checkedAt: string;
  services: {
    postgres: SistemaServiceHealth;
    keycloak: SistemaServiceHealth;
    alfresco: SistemaServiceHealth;
    opensearch: SistemaServiceHealth;
  };
  metrics: {
    databaseSizeBytes: number;
    totalSitios: number;
    totalExpedientes: number;
    totalDocumentos: number;
    totalBytesDocumentos: number;
    papeleraCount: number;
    papeleraBytes: number;
    retencionVencidos: number;
    retencionProximos: number;
  };
  storageByArea: Array<{
    area: string;
    documentos: number;
    bytes: number;
  }>;
}

export const SITE_ROLE_LABELS: Record<string, string> = {
  SiteManager: "Administrador de sitio",
  SiteCollaborator: "Colaborador (lee, sube y edita)",
  SiteContributor: "Colaborador básico (lee y sube)",
  SiteConsumer: "Solo lectura",
};

export const NODE_ROLE_LABELS: Record<string, string> = {
  Coordinator: "Coordinador (Control total)",
  Collaborator: "Colaborador (Lee, sube y edita)",
  Contributor: "Contribuidor (Lee y sube nuevos)",
  Editor: "Editor (Lee y edita existentes)",
  Consumer: "Lector (Solo lectura)",
};

export const VISIBILITY_LABELS: Record<string, string> = {
  PRIVATE: "Privado",
  MODERATED: "Moderado",
  PUBLIC: "Público",
};
