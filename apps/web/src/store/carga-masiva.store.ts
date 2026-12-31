import type { Dispatch, SetStateAction } from "react";
import { create } from "zustand";
import type {
  BulkRowItem,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";
import {
  type CambioDeLote,
  deshacerCambio,
} from "@/modules/documentos/utils/carga-masiva.utils/deshacerCambio";
import { useAuthStore } from "./auth.store";

/** Cómo se completan los datos; null equivale a en pantalla. */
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
  /** Tanda de la IA; con `control` mientras está leyendo. */
  ia: {
    control: AbortController | null;
    hechos: number;
    total: number;
  } | null;
  /** Detenida: la lectura adelantada no se reanuda sola. */
  iaPausada: boolean;
  /** Último cambio sobre varias filas, por si hay que revertirlo. */
  ultimoCambio: CambioDeLote | null;
}

interface CargaMasivaState extends CargaMasivaData {
  setRows: Dispatch<SetStateAction<BulkRowItem[]>>;
  /** Como setRows, pero se puede deshacer. */
  cambiarRows: (
    texto: string,
    cambio: (rows: BulkRowItem[]) => BulkRowItem[],
  ) => void;
  deshacer: () => void;
  /** Quita todo el lote; la carpeta destino se conserva. */
  vaciar: () => void;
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
  ia: null,
  iaPausada: false,
  ultimoCambio: null,
});

const resolver = <T>(value: SetStateAction<T>, prev: T): T =>
  typeof value === "function" ? (value as (p: T) => T)(prev) : value;

export const useCargaMasivaStore = create<CargaMasivaState>((set) => ({
  ...estadoInicial(),
  setRows: (value) => set((s) => ({ rows: resolver(value, s.rows) })),
  cambiarRows: (texto, cambio) =>
    set(({ rows: antes }) => {
      const despues = cambio(antes);
      return { rows: despues, ultimoCambio: { texto, antes, despues } };
    }),
  deshacer: () =>
    set(({ rows, ultimoCambio }) =>
      ultimoCambio
        ? { rows: deshacerCambio(rows, ultimoCambio), ultimoCambio: null }
        : {},
    ),
  vaciar: () =>
    set({
      rows: [],
      selectedIds: new Set(),
      bannerError: null,
      modo: null,
      ia: null,
      iaPausada: false,
      ultimoCambio: null,
    }),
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
