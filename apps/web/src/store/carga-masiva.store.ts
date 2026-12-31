import type { Dispatch, SetStateAction } from "react";
import { create } from "zustand";
import type {
  BulkRowItem,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";
import { useAuthStore } from "./auth.store";

/** Cómo se completan los datos; null mientras no se elige. */
export type ModoRevision = "excel" | "pantalla" | null;

/** Lote de carga masiva: vive fuera de la página para seguir al navegar. */
interface CargaMasivaData {
  rows: BulkRowItem[];
  selectedIds: Set<string>;
  selectedFolder: SelectedSpaceFolder | null;
  bannerError: string | null;
  modo: ModoRevision;
  /** Ya se intentó recuperar el borrador guardado. */
  listo: boolean;
  isUploading: boolean;
  isStopping: boolean;
  /** Avance de la tanda en curso o de la última. */
  progreso: { hechos: number; total: number };
  /** La tanda terminó y nadie volvió a mirar el resultado. */
  resultadoSinVer: boolean;
  /** Soltados en «Mis espacios», por agregar al abrir la página. */
  archivosSoltados: File[];
}

interface CargaMasivaState extends CargaMasivaData {
  setRows: Dispatch<SetStateAction<BulkRowItem[]>>;
  setSelectedIds: Dispatch<SetStateAction<Set<string>>>;
  setSelectedFolder: (folder: SelectedSpaceFolder | null) => void;
  setBannerError: Dispatch<SetStateAction<string | null>>;
}

const estadoInicial = (): CargaMasivaData => ({
  rows: [],
  selectedIds: new Set(),
  selectedFolder: null,
  bannerError: null,
  modo: null,
  listo: false,
  isUploading: false,
  isStopping: false,
  progreso: { hechos: 0, total: 0 },
  resultadoSinVer: false,
  archivosSoltados: [],
});

const resolver = <T>(value: SetStateAction<T>, prev: T): T =>
  typeof value === "function" ? (value as (p: T) => T)(prev) : value;

export const useCargaMasivaStore = create<CargaMasivaState>((set) => ({
  ...estadoInicial(),
  setRows: (value) => set((s) => ({ rows: resolver(value, s.rows) })),
  setSelectedIds: (value) =>
    set((s) => ({ selectedIds: resolver(value, s.selectedIds) })),
  setSelectedFolder: (selectedFolder) => set({ selectedFolder }),
  setBannerError: (value) =>
    set((s) => ({ bannerError: resolver(value, s.bannerError) })),
}));

// Al cerrar sesión el lote no debe quedar para el siguiente usuario.
useAuthStore.subscribe((auth, previo) => {
  if (previo.user && auth.user?.id !== previo.user.id) {
    useCargaMasivaStore.setState(estadoInicial());
  }
});
