import { useCallback, useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import type { BulkRowItem } from "../../types";

const MAX_UNDO_HISTORY = 15;

/** Filas de la grilla con selección, deshacer y aviso al salir. */
export function useBulkHistory(isUploading: boolean) {
  const [rows, setRows] = useState<BulkRowItem[]>([]);
  const [history, setHistory] = useState<BulkRowItem[][]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  // Proteger salida accidental mientras haya filas pendientes o carga en curso
  useEffect(() => {
    const hasUnsaved =
      isUploading || rows.some((r) => r.status !== "success");
    if (!hasUnsaved) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isUploading, rows]);

  const pushUndoSnapshot = useCallback((currentRows: BulkRowItem[]) => {
    setHistory((prev) => {
      const next = [...prev, currentRows];
      return next.length > MAX_UNDO_HISTORY
        ? next.slice(next.length - MAX_UNDO_HISTORY)
        : next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (isUploading) return;
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const snapshot = prev[prev.length - 1];
      setRows(snapshot);
      toast.info("Último cambio deshecho");
      return prev.slice(0, -1);
    });
  }, [isUploading]);

  // Atajo global Ctrl+Z cuando el foco no está en un input de texto
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      if (e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target instanceof HTMLInputElement &&
        (target.type === "text" ||
          target.type === "search" ||
          target.type === "date");
      if (isTextInput || target instanceof HTMLTextAreaElement) return;
      if (history.length > 0 && !isUploading) {
        e.preventDefault();
        handleUndo();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [handleUndo, history.length, isUploading]);

  return {
    rows,
    setRows,
    history,
    selectedIds,
    setSelectedIds,
    pushUndoSnapshot,
    handleUndo,
  };
}

export type BulkHistory = ReturnType<typeof useBulkHistory>;
