import type { PaginationMeta } from "@/types/pagination.types";
import type { Documento } from "@/modules/documentos/types";

export interface DocumentosTableProps {
  items: Documento[];
  meta?: PaginationMeta;
  isLoading?: boolean;
  errorMessage?: string | null;
  onPageChange?: (page: number) => void;
  downloadingId: string | null;
  isDeleting: boolean;
  onPreview: (documento: Documento) => void;
  onEditFicha: (documento: Documento) => void;
  onMove: (documento: Documento) => void;
  onGoToFolder: (documento: Documento) => void;
  onDownload: (documento: Documento) => void;
  onBatchDownload: (documentos: Documento[]) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  onOpenFlujo?: (documento: Documento) => void;
  onDelete: (documento: Documento) => void;
}
