import type { AlfrescoPagination } from "./common.types";

export type AlfrescoLockType = "ALLOW_OWNER_CHANGES" | "FULL";
export type AlfrescoLockLifetime = "PERSISTENT" | "EPHEMERAL";

export interface RepoNodeVersion {
  id: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  modifiedAt?: string;
  modifiedByUser?: { id: string; displayName: string };
  content?: {
    mimeType: string;
    mimeTypeName?: string;
    sizeInBytes: number;
  };
  versionComment?: string;
}

export interface RepoNodeVersionList {
  items: RepoNodeVersion[];
  pagination: AlfrescoPagination;
}

export interface RepoNodeRendition {
  id: string;
  status: "CREATED" | "NOT_CREATED" | string;
  content?: {
    mimeType: string;
    mimeTypeName?: string;
    sizeInBytes: number;
  };
}

export interface RepoDownloadZipStatus {
  id: string;
  status:
    | "PENDING"
    | "IN_PROGRESS"
    | "DONE"
    | "MAX_CONTENT_SIZE_EXCEEDED"
    | "CANCELLED"
    | string;
  filesAdded: number;
  bytesAdded: number;
  totalFiles: number;
  totalBytes: number;
}
