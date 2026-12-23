import type { AlfrescoFolderPermissions } from "@/modules/alfresco";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import type {
  BulkDefaults,
  BulkDestinationMode,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";

export const NONE_VALUE = "__NONE__";

export const CURRENT_YEAR = new Date().getFullYear();

export interface CargaMasivaToolbarProps {
  destinationMode: BulkDestinationMode;
  commonExpedienteId: string;
  selectedFolder: SelectedSpaceFolder | null;
  folderPermissions?: AlfrescoFolderPermissions;
  isCheckingPermissions: boolean;
  permissionsError?: string | null;
  defaults: BulkDefaults;
  expedientes: Expediente[];
  tipos: CatTipoDocumental[];
  hasRows: boolean;
  selectedCount: number;
  canUndo: boolean;
  isUploading: boolean;
  onDestinationModeChange: (mode: BulkDestinationMode) => void;
  onCommonExpedienteChange: (id: string) => void;
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
  onDefaultsChange: (next: BulkDefaults) => void;
  onApplyDefaults: (scope: "empty" | "selected" | "all") => void;
  onExportCsv: () => void;
  onImportCsvFile: (file: File) => void;
  onUndo: () => void;
}
