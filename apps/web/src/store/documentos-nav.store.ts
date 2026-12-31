import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SelectedSpaceFolder } from "@/modules/documentos/types";
import type { OrdenArchivos } from "@/modules/documentos/utils/contenido-carpeta.utils";

export type DocumentosLayout = "list" | "grid";

interface DocumentosNavState {
  layout: DocumentosLayout;
  setLayout: (layout: DocumentosLayout) => void;
  /** Filas por página en «Todos los registros». */
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  /** Orden de los archivos en la cuadrícula. */
  ordenArchivos: OrdenArchivos;
  setOrdenArchivos: (orden: OrdenArchivos) => void;
  /** Última carpeta visitada, separada por usuario. */
  lastFolderByUser: Record<string, SelectedSpaceFolder>;
  rememberFolder: (username: string, folder: SelectedSpaceFolder) => void;
  forgetFolder: (username: string) => void;
  /** Archivo soltado sobre una carpeta, pendiente de registrar (no se persiste). */
  pendingFile: File | null;
  setPendingFile: (file: File | null) => void;
}

export const useDocumentosNavStore = create<DocumentosNavState>()(
  persist(
    (set) => ({
      layout: "list",
      setLayout: (layout) => set({ layout }),
      pageSize: 15,
      setPageSize: (pageSize) => set({ pageSize }),
      ordenArchivos: { campo: "nombre", desc: false },
      setOrdenArchivos: (ordenArchivos) => set({ ordenArchivos }),
      lastFolderByUser: {},
      rememberFolder: (username, folder) =>
        set((state) => ({
          lastFolderByUser: {
            ...state.lastFolderByUser,
            [username]: folder,
          },
        })),
      forgetFolder: (username) =>
        set((state) => {
          const lastFolderByUser = { ...state.lastFolderByUser };
          delete lastFolderByUser[username];
          return { lastFolderByUser };
        }),
      pendingFile: null,
      setPendingFile: (pendingFile) => set({ pendingFile }),
    }),
    {
      name: "registro-documental-documentos",
      partialize: (state) => ({
        layout: state.layout,
        pageSize: state.pageSize,
        ordenArchivos: state.ordenArchivos,
        lastFolderByUser: state.lastFolderByUser,
      }),
    },
  ),
);
