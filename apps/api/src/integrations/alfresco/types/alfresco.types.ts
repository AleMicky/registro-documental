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
