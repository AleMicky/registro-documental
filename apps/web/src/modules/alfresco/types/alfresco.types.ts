export interface AlfrescoHealthStatus {
  status: "up" | "down";
  url: string;
  message?: string;
}

export type AlfrescoSiteRole =
  | "SiteManager"
  | "SiteCollaborator"
  | "SiteContributor"
  | "SiteConsumer"
  | (string & {});

export interface AlfrescoUserSite {
  id: string;
  guid?: string;
  title: string;
  description?: string;
  visibility: string;
  role: AlfrescoSiteRole;
  documentLibraryId: string | null;
}

export interface AlfrescoNode {
  id: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  parentId?: string;
  modifiedAt?: string;
  modifiedByUser?: { id: string; displayName: string };
  path?: {
    name?: string;
    /** Carpetas desde la raíz del repositorio hasta la que lo contiene. */
    elements?: { id: string; name: string; nodeType?: string }[];
  };
  properties?: Record<string, unknown>;
}

export interface AlfrescoNodeList {
  items: AlfrescoNode[];
  pagination: {
    count: number;
    hasMoreItems: boolean;
    totalItems?: number;
    skipCount: number;
    maxItems: number;
  };
}

export interface AlfrescoFolderPermissions {
  folderId: string;
  folderName: string;
  folderDescription?: string | null;
  folderModifiedAt?: string | null;
  folderModifiedBy?: string | null;
  folderPath: string | null;
  siteId: string | null;
  siteRole: AlfrescoSiteRole | null;
  username: string;
  canUpload: boolean;
  reason: string;
}

export interface AlfrescoVersion {
  id: string;
  name: string;
  modifiedAt?: string;
  modifiedByUser?: {
    id: string;
    displayName: string;
  };
  content?: {
    mimeType: string;
    sizeInBytes: number;
  };
  versionComment?: string;
}

export interface AlfrescoVersionList {
  items: AlfrescoVersion[];
  pagination: {
    count: number;
    hasMoreItems: boolean;
    totalItems?: number;
    skipCount: number;
    maxItems: number;
  };
}
