import type { Documento, FolderDocumentItem } from "@/modules/documentos/types";

export type FichaFilterMode = "all" | "cataloged" | "uncataloged";

export interface FolderDocumentosTableProps {
  items: FolderDocumentItem[];
  isLoading: boolean;
  errorMessage?: string | null;
  canModify?: boolean;
  readOnlyReason?: string;
  downloadingId: string | null;
  isDeleting: boolean;
  onView: (item: FolderDocumentItem) => void;
  onDownload: (documento: Documento) => void;
  onBatchDownload: (documentos: Documento[]) => void;
  onEditFicha: (documento: Documento) => void;
  onCatalogar: (item: FolderDocumentItem) => void;
  onMove: (documento: Documento) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  onDelete: (documento: Documento) => void;
}
