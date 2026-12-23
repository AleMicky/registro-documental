import type { SelectedSpaceFolder } from "@/modules/documentos/types";

export type DocumentosViewMode = "espacios" | "todos";

export interface DocumentosLocationState {
  restoreFolder?: SelectedSpaceFolder | null;
}
