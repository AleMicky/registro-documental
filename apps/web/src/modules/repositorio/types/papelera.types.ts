import type { AlfrescoPagination } from "./common.types";

export interface DeletedNodeItem {
  id: string;
  name: string;
  nodeType: string;
  properties?: Record<string, unknown>;
  isFolder: boolean;
  isFile: boolean;
  archivedAt?: string;
  archivedByUser?: {
    id: string;
    displayName: string;
  };
  content?: {
    mimeType: string;
    sizeInBytes: number;
  };
  path?: {
    name?: string;
  };
}

export interface DeletedNodeList {
  items: DeletedNodeItem[];
  pagination: AlfrescoPagination;
}
