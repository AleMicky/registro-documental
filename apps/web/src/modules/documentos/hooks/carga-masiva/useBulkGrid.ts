import { useEffect, useState } from "react";
import type { BulkRowItem } from "../../types";

/** Filas de la grilla con selección y aviso al salir. */
export function useBulkGrid(isUploading: boolean) {
  const [rows, setRows] = useState<BulkRowItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  // Proteger salida accidental mientras haya filas pendientes o carga en curso
  useEffect(() => {
    const hasUnsaved = isUploading || rows.some((r) => r.status !== "success");
    if (!hasUnsaved) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isUploading, rows]);

  return { rows, setRows, selectedIds, setSelectedIds };
}

export type BulkGrid = ReturnType<typeof useBulkGrid>;
