import type { AlfrescoFolderPermissions } from "@/modules/alfresco";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type {
  BulkDefaults,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";

export const NONE_VALUE = "__NONE__";

export interface CargaMasivaToolbarProps {
  selectedFolder: SelectedSpaceFolder | null;
  folderPermissions?: AlfrescoFolderPermissions;
  isCheckingPermissions: boolean;
  permissionsError?: string | null;
  defaults: BulkDefaults;
  camposVisibles: string[];
  tipos: CatTipoDocumental[];
  hasRows: boolean;
  selectedCount: number;
  canUndo: boolean;
  isUploading: boolean;
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
  onDefaultsChange: (next: BulkDefaults) => void;
  onApplyDefaults: (scope: "empty" | "selected" | "all") => void;
  onExportCsv: () => void;
  onImportCsvFile: (file: File) => void;
  onUndo: () => void;
}
