import type { AlfrescoSiteRole } from "@/modules/alfresco";
import type { CreateDocumentoPayload, Documento } from "./documento.types";

export interface FolderDocumentItem {
  alfrescoNodeId: string;
  nombreArchivo: string;
  mimeType: string;
  tamanoBytes: number;
  alfrescoPath: string | null;
  modifiedAt: string | null;
  modifiedBy: string | null;
  createdByAlfresco: string | null;
  versionLabel: string;
  shareUrl: string;
  hasFicha: boolean;
  documento: Documento | null;
}

export interface FolderDocumentsResponse {
  folderId: string;
  siteId: string | null;
  items: FolderDocumentItem[];
  total: number;
  /** La carpeta tiene más archivos que los devueltos. */
  truncado: boolean;
}

export interface SpaceFolderCrumb {
  folderId: string;
  folderName: string;
}

export interface SubcarpetaItem extends SpaceFolderCrumb {
  description?: string;
  modifiedAt?: string;
  modifiedBy?: string;
}

export interface SelectedSpaceFolder {
  folderId: string;
  folderName: string;
  siteId: string;
  siteTitle: string;
  /** Sin definir si el usuario no es miembro (p. ej. un administrador). */
  siteRole?: AlfrescoSiteRole;
  displayPath: string;
  /** Nodo de la biblioteca de documentos del sitio. */
  rootFolderId?: string;
  /** Carpetas entre la biblioteca y la carpeta seleccionada. */
  ancestors?: SpaceFolderCrumb[];
}

/** Mismos metadatos que al subir, referidos a un archivo que ya existe. */
export interface CatalogarDocumentoPayload
  extends Omit<
    CreateDocumentoPayload,
    "file" | "proyectoCodigo" | "parentFolderId"
  > {
  alfrescoNodeId: string;
  codigo?: string;
}

export interface MoveDocumentoPayload {
  expedienteId?: string;
  targetFolderId?: string;
}
