import type { AlfrescoPagination } from "./common.types";

export interface RepoTag {
  id: string;
  tag: string;
  count?: number;
}

export interface RepoTagList {
  items: RepoTag[];
  pagination: AlfrescoPagination;
}

export interface RepoComment {
  id: string;
  content: string;
  createdBy?: { id: string; displayName: string };
  createdAt?: string;
  modifiedBy?: { id: string; displayName: string };
  modifiedAt?: string;
  edited?: boolean;
}

export interface RepoCommentList {
  items: RepoComment[];
  pagination: AlfrescoPagination;
}
