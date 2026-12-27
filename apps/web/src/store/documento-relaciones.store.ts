import { create } from "zustand";
import type { Documento } from "@/modules/documentos/types/documento.types";

interface DocumentoRelacionesState {
  /** Documento cuyo diálogo de relaciones está abierto. */
  documento: Documento | null;
  abrir: (documento: Documento) => void;
  cerrar: () => void;
}

export const useDocumentoRelacionesStore = create<DocumentoRelacionesState>(
  (set) => ({
    documento: null,
    abrir: (documento) => set({ documento }),
    cerrar: () => set({ documento: null }),
  }),
);
