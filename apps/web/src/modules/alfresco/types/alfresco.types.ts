export interface AlfrescoHealthStatus {
  status: "up" | "down";
  url: string;
  message?: string;
}

export interface AlfrescoVersion {
  id: string;
  name: string;
  modifiedAt?: string;
  modifiedByUser?: {
    id: string;
    displayName: string;
  };
  content?: {
    mimeType: string;
    sizeInBytes: number;
  };
  versionComment?: string;
}

export interface AlfrescoVersionList {
  items: AlfrescoVersion[];
  pagination: {
    count: number;
    hasMoreItems: boolean;
    totalItems?: number;
    skipCount: number;
    maxItems: number;
  };
}
