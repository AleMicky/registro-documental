import type { Readable } from 'node:stream';
import type {
  AlfrescoPermissionElement,
  AlfrescoSiteVisibility,
} from './alfresco-admin.types';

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

export interface UpdateNodePermissionsParams {
  isInheritanceEnabled?: boolean;
  locallySet?: AlfrescoPermissionElement[];
}

export interface ListChildrenOptions {
  skipCount?: number;
  maxItems?: number;
  relativePath?: string;
  where?: string;
  includePermissions?: boolean;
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
  /** Contenido respaldado en disco (`openAsBlob`) para no cargarlo en memoria. */
  content: Blob;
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
  orden?: { campo: string; ascendente: boolean };
  /** Fragmentos donde aparece lo buscado. */
  highlight?: {
    prefix: string;
    postfix: string;
    snippetCount: number;
    fragmentSize: number;
    fields: { field: string }[];
  };
}

export interface DownloadedContent {
  stream: Readable;
  contentType: string;
  fileName?: string;
  contentLength?: number;
}

export interface UploadedFilePayload {
  originalname: string;
  mimetype: string;
  size: number;
  /** Archivo temporal; se elimina al terminar la petición. */
  path: string;
}
