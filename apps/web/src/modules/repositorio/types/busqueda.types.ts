import type { AlfrescoPagination } from "./common.types";

export interface RepoSharedLink {
  id: string;
  nodeId: string;
  name: string;
  title?: string;
  description?: string;
  modifiedAt?: string;
  sharedByUser?: { id: string; displayName: string };
  content?: {
    mimeType: string;
    sizeInBytes: number;
  };
  expiresAt?: string;
}

export interface RepoSharedLinkList {
  items: RepoSharedLink[];
  pagination: AlfrescoPagination;
}
