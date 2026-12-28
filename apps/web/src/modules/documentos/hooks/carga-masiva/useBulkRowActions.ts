import { useCallback, type Dispatch, type SetStateAction } from "react";
import { toast } from "@/lib/toast";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import {
  applyCellValueToRow,
  deriveTitleFromFileName,
  nextBulkRowId,
} from "../../utils/carga-masiva.utils";
import { leerDatosDeArchivo } from "../../utils/carga-masiva.utils/leerDatosDeArchivo";
import type { BulkHistory } from "./useBulkHistory";

interface Params {
  grid: BulkHistory;
  visibleRows: BulkRowItem[];
  setBannerError: Dispatch<SetStateAction<string | null>>;
}

export function useBulkRowActions({
  grid,
  visibleRows,
  setBannerError,
}: Params) {
  const { setRows, selectedIds, setSelectedIds, pushUndoSnapshot } = grid;

  const handleFilesAdded = useCallback(
    (incomingFiles: File[]) => {
      setBannerError(null);
      setRows((prev) => {
        const existingKeys = new Set(
          prev.map((r) => `${r.file.name}::${r.file.size}`),
        );
        const added: BulkRowItem[] = [];
        let skipped = 0;

        for (const file of incomingFiles) {
          const key = `${file.name}::${file.size}`;
          if (existingKeys.has(key)) {
            skipped += 1;
            continue;
          }
          existingKeys.add(key);
          added.push({
            id: nextBulkRowId(),
            file,
            titulo: deriveTitleFromFileName(file.name),
            metadatos: {},
            delArchivo: {},
            status: "pending",
            errorMessage: null,
            createdDocumento: null,
          });
        }

        if (skipped > 0) {
          toast.info(
            `Se omitieron ${skipped} archivo(s) duplicado(s) que ya estaban en la grilla.`,
          );
        }
        if (added.length > 0) {
          pushUndoSnapshot(prev);
          return [...prev, ...added];
        }
        return prev;
      });

      // Igual que el formulario: completa la fila con las propiedades del archivo.
      for (const file of incomingFiles) {
        void leerDatosDeArchivo(file).then((datos) => {
          if (!datos) return;
          const { titulo, ...delArchivo } = datos;
          setRows((prev) =>
            prev.map((row) =>
              row.file === file
                ? {
                    ...row,
                    delArchivo,
                    titulo:
                      titulo &&
                      row.titulo === deriveTitleFromFileName(file.name)
                        ? titulo
                        : row.titulo,
                  }
                : row,
            ),
          );
        });
      }
    },
    [pushUndoSnapshot, setBannerError, setRows],
  );

  const handleCellChange = useCallback(
    (rowId: string, col: BulkColumnDef, value: unknown) => {
      setRows((prev) =>
        prev.map((row) =>
          row.id === rowId ? applyCellValueToRow(row, col, value) : row,
        ),
      );
    },
    [setRows],
  );

  const handleToggleSelectRow = useCallback(
    (rowId: string) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(rowId)) next.delete(rowId);
        else next.add(rowId);
        return next;
      });
    },
    [setSelectedIds],
  );

  const handleToggleSelectAllVisible = useCallback(
    (checked: boolean) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const row of visibleRows) {
          if (row.status === "success" || row.status === "uploading") continue;
          if (checked) next.add(row.id);
          else next.delete(row.id);
        }
        return next;
      });
    },
    [setSelectedIds, visibleRows],
  );

  const handleRemoveRow = useCallback(
    (rowId: string) => {
      setRows((prev) => {
        pushUndoSnapshot(prev);
        return prev.filter((r) => r.id !== rowId);
      });
      setSelectedIds((prev) => {
        if (!prev.has(rowId)) return prev;
        const next = new Set(prev);
        next.delete(rowId);
        return next;
      });
    },
    [pushUndoSnapshot, setRows, setSelectedIds],
  );

  const handleRemoveSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    setRows((prev) => {
      pushUndoSnapshot(prev);
      return prev.filter(
        (r) =>
          !selectedIds.has(r.id) ||
          r.status === "success" ||
          r.status === "uploading",
      );
    });
    setSelectedIds(new Set());
  }, [pushUndoSnapshot, selectedIds, setRows, setSelectedIds]);

  const handleClearCompleted = useCallback(() => {
    setRows((prev) => {
      pushUndoSnapshot(prev);
      return prev.filter((r) => r.status !== "success");
    });
  }, [pushUndoSnapshot, setRows]);

  return {
    handleFilesAdded,
    handleCellChange,
    handleToggleSelectRow,
    handleToggleSelectAllVisible,
    handleRemoveRow,
    handleRemoveSelected,
    handleClearCompleted,
  };
}
