import { type Expediente } from "@/modules/expedientes";
import { type DocumentoFormMode } from "@/modules/documentos/components/form";
import type {
  Documento,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";

export interface DocumentoFormWorkspaceProps {
  mode: DocumentoFormMode;
  documento: Documento | null;
  catalogItem: FolderDocumentItem | null;
  catalogNodeId: string | null;
  targetFolder: SelectedSpaceFolder | null;
  defaultExpedienteId: string;
  expedientes: Expediente[];
  onBack: () => void;
  onSuccess: () => void;
  onEdit: (documento: Documento) => void;
  onNew: () => void;
}
