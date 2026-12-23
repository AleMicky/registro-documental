import { type Documento, type SearchDocumentItem } from "@/modules/documentos";

export interface BusquedaResultsTableProps {
  items: SearchDocumentItem[];
  isLoading: boolean;
  isFetching: boolean;
  errorMessage: string | null;
  usedFullText: boolean;
  downloadingId: string | null;
  onPreview: (item: SearchDocumentItem) => void;
  onDownload: (doc: Documento) => void;
  onBatchDownload: (docs: Documento[]) => void;
  onResetFilters: () => void;
}
