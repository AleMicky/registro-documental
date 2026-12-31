import type { DocumentosPageActions } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageActions";
import type { DocumentosPageState } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageState";
import type { SelectedSpaceFolder } from "@/modules/documentos/types";

export type DocumentosViewMode = "espacios" | "todos";

export interface DocumentosLocationState {
  restoreFolder?: SelectedSpaceFolder | null;
}

/** Cada vista recibe el estado y las acciones de la página ya agrupados. */
export interface DocumentosViewProps {
  state: DocumentosPageState;
  actions: DocumentosPageActions;
}
