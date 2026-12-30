import type {
  AlfrescoUserInfo,
  AlfrescoContentInfo,
  AlfrescoPathInfo,
  AlfrescoPagination,
} from './alfresco-node.types';

export interface AlfrescoPermissionElement {
  authorityId: string;
  name: string;
  accessStatus: 'ALLOWED' | 'DENIED';
}

export interface AlfrescoPermissionsInfo {
  isInheritanceEnabled?: boolean;
  inherited?: AlfrescoPermissionElement[];
  locallySet?: AlfrescoPermissionElement[];
  settable?: string[];
}

export type AlfrescoSiteVisibility = 'PUBLIC' | 'MODERATED' | 'PRIVATE';

export type AlfrescoSiteRole =
  | 'SiteManager'
  | 'SiteCollaborator'
  | 'SiteContributor'
  | 'SiteConsumer'
  | (string & {});

export type AlfrescoNodePermissionRole =
  | 'Coordinator'
  | 'Collaborator'
  | 'Contributor'
  | 'Editor'
  | 'Consumer'
  | (string & {});

export type AlfrescoNodeAction = 'read' | 'create' | 'edit' | 'delete';

export interface AlfrescoSite {
  id: string;
  guid?: string;
  title: string;
  description?: string;
  visibility: AlfrescoSiteVisibility | (string & {});
  role?: AlfrescoSiteRole;
  documentLibraryId: string | null;
}

export interface AlfrescoSiteList {
  items: AlfrescoSite[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoSiteGroupMember {
  id: string;
  displayName: string;
  role: AlfrescoSiteRole;
}

export interface AlfrescoSitePersonMember {
  id: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  enabled?: boolean;
  role: AlfrescoSiteRole;
}

export interface AlfrescoNodePermissionsDetail {
  nodeId: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  path: string | null;
  isInheritanceEnabled: boolean;
  inherited: AlfrescoPermissionElement[];
  locallySet: AlfrescoPermissionElement[];
  settable: string[];
}

export interface AlfrescoDeletedNode {
  id: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  archivedAt?: string;
  archivedByUser?: AlfrescoUserInfo;
  createdAt?: string;
  modifiedAt?: string;
  content?: AlfrescoContentInfo;
  path?: AlfrescoPathInfo;
  properties?: Record<string, unknown>;
}

export interface AlfrescoDeletedNodeList {
  items: AlfrescoDeletedNode[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoEffectiveNodePermissions {
  nodeId: string;
  nodeName: string;
  nodePath: string | null;
  isFolder: boolean;
  siteId: string | null;
  siteRole: AlfrescoSiteRole | null;
  username: string;
  canRead: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canManagePermissions: boolean;
  reason: string;
}

export interface AlfrescoUserContext {
  username: string;
  roles?: string[];
}

export interface AlfrescoSyncUserInput {
  username: string;
  email?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
  password?: string;
}

export interface AlfrescoUpdateUserInput {
  email?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  enabled?: boolean;
  password?: string;
  createIfMissing?: boolean;
}

export interface AlfrescoPerson {
  id: string;
  firstName: string;
  lastName?: string;
  displayName?: string;
  email?: string;
  enabled?: boolean;
  emailNotificationsEnabled?: boolean;
  jobTitle?: string;
  description?: string;
}

export interface AlfrescoPersonList {
  items: AlfrescoPerson[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoGroup {
  id: string;
  displayName: string;
  isRoot?: boolean;
  parentIds?: string[];
  zones?: string[];
}

export interface AlfrescoGroupList {
  items: AlfrescoGroup[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoEnsureGroupInput {
  id?: string;
  displayName: string;
  parentGroupId?: string;
}

export interface AlfrescoUserSite {
  id: string;
  guid?: string;
  title: string;
  description?: string;
  visibility: string;
  role: AlfrescoSiteRole;
  documentLibraryId: string | null;
}

export interface AlfrescoFolderPermissions {
  folderId: string;
  folderName: string;
  folderDescription: string | null;
  folderModifiedAt: string | null;
  folderModifiedBy: string | null;
  folderPath: string | null;
  siteId: string | null;
  siteRole: AlfrescoSiteRole | null;
  username: string;
  canUpload: boolean;
  reason: string;
}
