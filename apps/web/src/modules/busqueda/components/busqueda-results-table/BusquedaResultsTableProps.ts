import type { ReactNode } from "react";
import type { ServerPaginationConfig } from "@/components/common/data-table/DataTablePagination";
import type { FragmentosBusqueda, SearchDocumentItem } from "@/modules/documentos";
import type { BusquedaOpciones } from "../../hooks/useBusquedaOpciones";

export interface BusquedaResultsTableProps {
  /** Sin definir hasta que llega la primera respuesta. */
  pagination?: ServerPaginationConfig;
  items: SearchDocumentItem[];
  /** Lo buscado, para resaltarlo. */
  terminos: string[];
  /** Partes del contenido que coinciden, por nodo. */
  fragmentos?: FragmentosBusqueda;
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
  /** Hay más coincidencias que las que se revisaron. */
  truncado: boolean;
  sinResultados: ReactNode;
  /** Control de orden, junto a las opciones de la tabla. */
  orden: ReactNode;
  /** Nodo que se está descargando. */
  downloadingId: string | null;
  /** Archivo cuya carpeta se está abriendo. */
  abriendoId: string | null;
  onAbrirCarpeta: (nodeId: string) => void;
  onPreview: (item: SearchDocumentItem) => void;
  onDownload: (item: SearchDocumentItem) => void;
  onBatchDownload: (items: SearchDocumentItem[]) => void;
}
