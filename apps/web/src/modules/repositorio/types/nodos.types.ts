import type { AlfrescoPagination } from "./common.types";

export type AlfrescoNodeRole =
  | "Coordinator"
  | "Collaborator"
  | "Contributor"
  | "Editor"
  | "Consumer";

export interface RepoNodeItem {
  id: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  isFile: boolean;
  isLocked?: boolean;
  parentId?: string;
  createdAt?: string;
  modifiedAt?: string;
  modifiedByUser?: {
    id: string;
    displayName: string;
  };
  content?: {
    mimeType: string;
    mimeTypeName?: string;
    sizeInBytes: number;
  };
  aspectNames?: string[];
  path?: {
    name?: string;
  };
  properties?: Record<string, unknown>;
  /** Solo en listados de carpetas. */
  accesoPersonalizado?: boolean;
}

export interface RepoNodeList {
  items: RepoNodeItem[];
  pagination: AlfrescoPagination;
}

export interface NodePermissionEntry {
  authorityId: string;
  name: string;
  accessStatus: "ALLOWED" | "DENIED";
}

export interface NodePermissionsDetail {
  nodeId: string;
  name: string;
  nodeType: string;
  isFolder: boolean;
  path: string | null;
  isInheritanceEnabled: boolean;
  inherited: NodePermissionEntry[];
  locallySet: NodePermissionEntry[];
  settable: string[];
}

export interface UpdateNodePermissionsPayload {
  isInheritanceEnabled?: boolean;
  locallySet?: NodePermissionEntry[];
}

export const NODE_ROLE_LABELS: Record<string, string> = {
  Coordinator: "Coordinador (Control total)",
  Collaborator: "Colaborador (Lee, sube y edita)",
  Contributor: "Contribuidor (Lee y sube nuevos)",
  Editor: "Editor (Lee y edita existentes)",
  Consumer: "Lector (Solo lectura)",
};
