import type { ReactNode } from "react";
import type { PaginationMeta } from "@/types/pagination.types";
import type { Documento } from "@/modules/documentos/types";

export interface DocumentosTableProps {
  items: Documento[];
  meta?: PaginationMeta;
  isLoading?: boolean;
  errorMessage?: string | null;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  /** Orden aplicado por la API a todo el listado. */
  orden?: string;
  onOrdenChange?: (orden: string) => void;
  /** Identifica página y filtros: al cambiar se descarta la selección. */
  selectionScope?: string;
  emptyState?: ReactNode;
  downloadingId: string | null;
  isDeleting: boolean;
  onPreview: (documento: Documento) => void;
  onEditFicha: (documento: Documento) => void;
  onMove: (documento: Documento) => void;
  /** Archivo cuya carpeta se está abriendo. */
  abriendoId?: string | null;
  onGoToFolder: (documento: Documento) => void;
  onDownload: (documento: Documento) => void;
  onBatchDownload: (documentos: Documento[]) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  onOpenFlujo?: (documento: Documento) => void;
  onDelete: (documento: Documento) => void;
}
