import type { AlfrescoPermissionsInfo } from './alfresco-admin.types';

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
  /** Solo en los resultados de una búsqueda. */
  search?: { highlight?: { field: string; snippets: string[] }[] };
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
  /** Calculado al listar carpetas: tiene reglas propias o no hereda. */
  accesoPersonalizado?: boolean;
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
