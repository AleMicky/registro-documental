export interface AlfrescoUserInfo {
  id: string;
  displayName: string;
}

export interface AlfrescoContentInfo {
  mimeType: string;
  mimeTypeName?: string;
  sizeInBytes: number;
  encoding?: string;
}

export interface AlfrescoPathElement {
  id: string;
  name: string;
  nodeType?: string;
}

export interface AlfrescoPathInfo {
  name?: string;
  isComplete?: boolean;
  elements?: AlfrescoPathElement[];
}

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

export interface AlfrescoNode {
  id: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  isLocked?: boolean;
  parentId?: string;
  createdAt?: string;
  modifiedAt?: string;
  createdByUser?: AlfrescoUserInfo;
  modifiedByUser?: AlfrescoUserInfo;
  content?: AlfrescoContentInfo;
  aspectNames?: string[];
  properties?: Record<string, unknown>;
  path?: AlfrescoPathInfo;
  permissions?: AlfrescoPermissionsInfo;
  allowableOperations?: string[];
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

export interface CreateSiteParams {
  id?: string;
  title: string;
  description?: string;
  visibility: AlfrescoSiteVisibility;
}

export interface UpdateSiteParams {
  title?: string;
  description?: string;
  visibility?: AlfrescoSiteVisibility;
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

export interface UpdateNodePermissionsParams {
  isInheritanceEnabled?: boolean;
  locallySet?: AlfrescoPermissionElement[];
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
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  modifiedAt?: string;
  modifiedByUser?: AlfrescoUserInfo;
  content?: AlfrescoContentInfo;
  aspectNames?: string[];
  properties?: Record<string, unknown>;
  versionComment?: string;
}

export interface AlfrescoPagination {
  count: number;
  hasMoreItems: boolean;
  totalItems?: number;
  skipCount: number;
  maxItems: number;
}

export interface AlfrescoNodeList {
  items: AlfrescoNode[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoVersionList {
  items: AlfrescoVersion[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoHealthStatus {
  status: 'up' | 'down';
  url: string;
  message?: string;
}

export interface ListChildrenOptions {
  skipCount?: number;
  maxItems?: number;
  relativePath?: string;
  where?: string;
}

export interface CreateFolderParams {
  name: string;
  parentId?: string;
  relativePath?: string;
  title?: string;
  description?: string;
  autoRename?: boolean;
  properties?: Record<string, unknown>;
}

export interface UploadDocumentParams {
  buffer: Buffer;
  originalName: string;
  mimeType?: string;
  parentId?: string;
  name?: string;
  relativePath?: string;
  title?: string;
  description?: string;
  autoRename?: boolean;
  overwrite?: boolean;
  majorVersion?: boolean;
  comment?: string;
  properties?: Record<string, unknown>;
}

export interface UpdateNodeParams {
  name?: string;
  title?: string;
  description?: string;
  aspectNames?: string[];
  properties?: Record<string, unknown>;
}

export interface UpdateContentOptions {
  mimeType?: string;
  majorVersion?: boolean;
  comment?: string;
  name?: string;
}

export interface SearchNodesOptions {
  query: string;
  /** Restricciones de alcance; Alfresco las aplica aparte de la consulta. */
  filterQueries?: string[];
  skipCount?: number;
  maxItems?: number;
}

export interface DownloadedContent {
  buffer: Buffer;
  contentType: string;
  fileName?: string;
  contentLength?: number;
}

export interface UploadedFilePayload {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}
