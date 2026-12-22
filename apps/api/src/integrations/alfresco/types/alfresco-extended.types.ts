import type {
  AlfrescoContentInfo,
  AlfrescoPagination,
  AlfrescoUserInfo,
} from './alfresco.types';

export type AlfrescoLockType = 'ALLOW_OWNER_CHANGES' | 'FULL';
export type AlfrescoLockLifetime = 'PERSISTENT' | 'EPHEMERAL';

export interface AlfrescoRendition {
  id: string;
  status: 'CREATED' | 'NOT_CREATED' | (string & {});
  content?: AlfrescoContentInfo;
}

export interface AlfrescoDownloadStatus {
  id: string;
  status:
    | 'PENDING'
    | 'IN_PROGRESS'
    | 'DONE'
    | 'MAX_CONTENT_SIZE_EXCEEDED'
    | 'CANCELLED'
    | (string & {});
  filesAdded: number;
  bytesAdded: number;
  totalFiles: number;
  totalBytes: number;
}

export interface AlfrescoTag {
  id: string;
  tag: string;
  count?: number;
}

export interface AlfrescoTagList {
  items: AlfrescoTag[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoComment {
  id: string;
  title?: string;
  content: string;
  createdBy?: AlfrescoUserInfo;
  createdAt?: string;
  modifiedBy?: AlfrescoUserInfo;
  modifiedAt?: string;
  edited?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

export interface AlfrescoCommentList {
  items: AlfrescoComment[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoSharedLink {
  id: string;
  nodeId: string;
  name: string;
  title?: string;
  description?: string;
  modifiedAt?: string;
  modifiedByUser?: AlfrescoUserInfo;
  sharedByUser?: AlfrescoUserInfo;
  content?: AlfrescoContentInfo;
  expiresAt?: string;
  allowableOperations?: string[];
}

export interface AlfrescoSharedLinkList {
  items: AlfrescoSharedLink[];
  pagination: AlfrescoPagination;
}

export interface AlfrescoCmmProperty {
  name: string;
  prefixedName?: string;
  title?: string;
  description?: string;
  dataType: string;
  multiValued: boolean;
  mandatory: boolean;
  defaultValue?: string;
  indexed?: boolean;
}

export interface AlfrescoCmmClass {
  name: string;
  prefixedName?: string;
  title?: string;
  description?: string;
  parentName?: string;
  properties: AlfrescoCmmProperty[];
}

export interface AlfrescoCmmModel {
  name: string;
  author?: string;
  description?: string;
  namespaceUri: string;
  namespacePrefix: string;
  status: 'ACTIVE' | 'DRAFT' | (string & {});
}

export interface AlfrescoCmmModelDetail extends AlfrescoCmmModel {
  types: AlfrescoCmmClass[];
  aspects: AlfrescoCmmClass[];
}

export interface AlfrescoDictionaryClass {
  id: string;
  title?: string;
  description?: string;
  isContainer?: boolean;
  model?: {
    id: string;
    author?: string;
    description?: string;
    namespaceUri?: string;
    namespacePrefix?: string;
  };
  parentId?: string;
  properties: Array<{
    id: string;
    title?: string;
    dataType?: string;
    isMandatory?: boolean;
    isMultiValued?: boolean;
  }>;
}

export interface AlfrescoDiscoveryModule {
  id: string;
  title?: string;
  description?: string;
  version?: string;
  installState?: string;
  installDate?: string;
}

export interface AlfrescoDiscoveryInfo {
  id: string;
  edition: string;
  version: {
    major: string;
    minor: string;
    patch: string;
    hotfix?: string;
    display: string;
  };
  license?: {
    issuedAt?: string;
    expiresAt?: string;
    remainingDays?: number;
    holder?: string;
    mode?: string;
  };
  status?: {
    isReadOnly?: boolean;
    isAuditEnabled?: boolean;
    isQuickShareEnabled?: boolean;
    isThumbnailGenerationEnabled?: boolean;
  };
  modules: AlfrescoDiscoveryModule[];
}

export interface AlfrescoAuditApp {
  id: string;
  name?: string;
  isEnabled: boolean;
  maxEntryId?: number;
  minEntryId?: number;
}

export interface AlfrescoAuditEntry {
  id: string;
  auditApplicationId: string;
  createdByUser?: AlfrescoUserInfo;
  createdAt?: string;
  values?: Record<string, unknown>;
}

export interface AlfrescoAuditEntryList {
  items: AlfrescoAuditEntry[];
  pagination: AlfrescoPagination;
}
