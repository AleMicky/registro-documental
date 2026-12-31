import { useShallow } from "zustand/react/shallow";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";

/** Filas de la grilla con selección. */
export function useBulkGrid() {
  return useCargaMasivaStore(
    useShallow((s) => ({
      rows: s.rows,
      setRows: s.setRows,
      cambiarRows: s.cambiarRows,
      selectedIds: s.selectedIds,
      setSelectedIds: s.setSelectedIds,
    })),
  );
}

export type BulkGrid = ReturnType<typeof useBulkGrid>;
