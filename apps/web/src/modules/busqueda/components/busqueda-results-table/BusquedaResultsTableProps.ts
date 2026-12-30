import type { ServerPaginationConfig } from "@/components/common/data-table/DataTablePagination";
import { type Documento, type SearchDocumentItem } from "@/modules/documentos";
import type { BusquedaOpciones } from "../../hooks/useBusquedaOpciones";

export interface BusquedaResultsTableProps {
  /** Sin definir hasta que llega la primera respuesta. */
  pagination?: ServerPaginationConfig;
  items: SearchDocumentItem[];
  /** Nombres de los tipos documentales, por código. */
  tipos: { value: string; label: string }[];
  /** Nombres de los sitios, para mostrar dónde está cada archivo. */
  sitios: BusquedaOpciones["sitios"];
  /** A dónde vuelve la ficha al cerrarse. */
  returnTo: string;
  isLoading: boolean;
  isFetching: boolean;
  errorMessage: string | null;
  usedFullText: boolean;
  downloadingId: string | null;
  /** Archivo cuya carpeta se está abriendo. */
  abriendoId: string | null;
  onAbrirCarpeta: (nodeId: string) => void;
  onPreview: (item: SearchDocumentItem) => void;
  onDownload: (doc: Documento) => void;
  onBatchDownload: (docs: Documento[]) => void;
  onResetFilters: () => void;
}
