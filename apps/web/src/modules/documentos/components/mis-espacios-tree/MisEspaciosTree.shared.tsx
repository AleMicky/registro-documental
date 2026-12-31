import { type AlfrescoUserSite } from "@/modules/alfresco";
import type {
  Documento,
  SelectedSpaceFolder,
  SpaceFolderCrumb,
} from "@/modules/documentos/types";

export interface MisEspaciosTreeProps {
  selectedFolderId: string | null;
  /** Carpetas que deben mostrarse abiertas para ver la seleccionada. */
  pathIds?: string[];
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
  /** Mover un documento arrastrado hasta la carpeta. */
  onDropDocumento?: (
    folder: SelectedSpaceFolder,
    documento: Documento,
  ) => void;
}

export function getRoleBadgeClass(role: string): string {
  if (role === "SiteManager") {
    return "border-primary/25 bg-primary/10 text-primary";
  }
  if (role === "SiteCollaborator" || role === "SiteContributor") {
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  }
  return "border-border/70 bg-muted/50 text-muted-foreground";
}

export interface FolderNodeProps {
  folderId: string;
  folderName: string;
  description?: string;
  site: AlfrescoUserSite;
  parentPath: string;
  ancestors: SpaceFolderCrumb[];
  rootFolderId?: string;
  depth: number;
  selectedFolderId: string | null;
  pathIds: string[];
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
  /** Mover un documento arrastrado hasta la carpeta. */
  onDropDocumento?: (
    folder: SelectedSpaceFolder,
    documento: Documento,
  ) => void;
}
