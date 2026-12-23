import type {
  AlfrescoPagination,
  AlfrescoSiteRole,
} from '../types/alfresco.types';

export interface AlfrescoEntryResponse<T> {
  entry: T;
}

export interface AlfrescoListResponse<T> {
  list: {
    pagination: AlfrescoPagination;
    entries: Array<{ entry: T }>;
  };
}

export interface AlfrescoSiteRoleEntry {
  id: string;
  guid?: string;
  role: AlfrescoSiteRole;
  site: {
    id: string;
    guid?: string;
    title: string;
    description?: string;
    visibility: string;
    role?: AlfrescoSiteRole;
  };
}

export interface AlfrescoSiteContainerEntry {
  id: string;
  folderId: string;
}

export interface AlfrescoGroupEntry {
  id: string;
  displayName?: string;
  isRoot?: boolean;
  parentIds?: string[];
  zones?: string[];
}

export interface AlfrescoSiteEntry {
  id: string;
  guid?: string;
  title: string;
  description?: string;
  visibility: string;
  role?: AlfrescoSiteRole;
}

export interface AlfrescoSiteGroupMemberEntry {
  id: string;
  role: AlfrescoSiteRole;
  group?: {
    id: string;
    displayName?: string;
  };
}

export interface AlfrescoSitePersonMemberEntry {
  id: string;
  role: AlfrescoSiteRole;
  person?: {
    id: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    email?: string;
    enabled?: boolean;
  };
}

export const READ_PERMISSIONS = new Set([
  'Coordinator',
  'Collaborator',
  'Contributor',
  'Editor',
  'Consumer',
  'SiteManager',
  'SiteCollaborator',
  'SiteContributor',
  'SiteConsumer',
  'All',
  'Read',
  'ReadProperties',
  'ReadContent',
  'ReadChildren',
]);

export const WRITE_PERMISSIONS = new Set([
  'Coordinator',
  'Collaborator',
  'Contributor',
  'SiteManager',
  'SiteCollaborator',
  'SiteContributor',
  'All',
  'Write',
  'CreateChildren',
]);

export const EDIT_PERMISSIONS = new Set([
  'Coordinator',
  'Collaborator',
  'Editor',
  'SiteManager',
  'SiteCollaborator',
  'All',
  'Write',
  'WriteProperties',
  'WriteContent',
]);

export const DELETE_PERMISSIONS = new Set([
  'Coordinator',
  'SiteManager',
  'All',
  'Delete',
  'DeleteNode',
  'DeleteChildren',
]);

export const MANAGE_PERMISSIONS = new Set([
  'Coordinator',
  'SiteManager',
  'All',
  'ChangePermissions',
]);

export const READ_SITE_ROLES = new Set([
  'SiteManager',
  'SiteCollaborator',
  'SiteContributor',
  'SiteConsumer',
]);

export const WRITE_SITE_ROLES = new Set([
  'SiteManager',
  'SiteCollaborator',
  'SiteContributor',
]);

export const EDIT_SITE_ROLES = new Set(['SiteManager', 'SiteCollaborator']);

export const DELETE_SITE_ROLES = new Set(['SiteManager']);

export interface AlfrescoErrorResponse {
  error?: {
    errorKey?: string;
    statusCode?: number;
    briefSummary?: string;
    descriptionURL?: string;
  };
}
