import type { ServerPaginationConfig } from "@/components/common/data-table/DataTablePagination";
import { type Documento, type SearchDocumentItem } from "@/modules/documentos";

export interface BusquedaResultsTableProps {
  /** Sin definir hasta que llega la primera respuesta. */
  pagination?: ServerPaginationConfig;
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
