import { useCallback, type Dispatch, type SetStateAction } from "react";
import { toast } from "@/lib/toast";
import type {
  BulkColumnDef,
  BulkDefaults,
  BulkDestinationMode,
  BulkRowItem,
} from "../../types";
import {
  applyCellValueToRow,
  deriveTitleFromFileName,
  nextBulkRowId,
} from "../../utils/carga-masiva.utils";
import type { BulkHistory } from "./useBulkHistory";

interface Params {
  grid: BulkHistory;
  visibleRows: BulkRowItem[];
  defaults: BulkDefaults;
  destinationMode: BulkDestinationMode;
  commonExpedienteId: string;
  setBannerError: Dispatch<SetStateAction<string | null>>;
}

export function useBulkRowActions({
  grid,
  visibleRows,
  defaults,
  destinationMode,
  commonExpedienteId,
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
            codigo: "",
            tipoDocumental: defaults.tipoDocumental,
            confidencialidad: defaults.confidencialidad,
            expedienteId:
              destinationMode === "per_row" ? commonExpedienteId : "",
            descripcion: "",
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
    },
    [
      commonExpedienteId,
      defaults.confidencialidad,
      defaults.tipoDocumental,
      destinationMode,
      pushUndoSnapshot,
      setBannerError,
      setRows,
    ],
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

  const handleApplyDefaults = useCallback(
    (scope: "empty" | "selected" | "all") => {
      if (!defaults.tipoDocumental && !defaults.confidencialidad) return;
      setRows((prev) => {
        pushUndoSnapshot(prev);
        let updated = 0;

        const next = prev.map((row) => {
          if (row.status === "success" || row.status === "uploading") {
            return row;
          }
          if (scope === "selected" && !selectedIds.has(row.id)) {
            return row;
          }

          let nextTipo = row.tipoDocumental;
          let nextConfid = row.confidencialidad;

          if (defaults.tipoDocumental) {
            if (scope !== "empty" || !row.tipoDocumental) {
              nextTipo = defaults.tipoDocumental;
            }
          }
          if (defaults.confidencialidad) {
            if (scope !== "empty" || !row.confidencialidad) {
              nextConfid = defaults.confidencialidad;
            }
          }

          if (
            nextTipo !== row.tipoDocumental ||
            nextConfid !== row.confidencialidad
          ) {
            updated += 1;
            return {
              ...row,
              tipoDocumental: nextTipo,
              confidencialidad: nextConfid,
              status: row.status === "error" ? ("pending" as const) : row.status,
              errorMessage: row.status === "error" ? null : row.errorMessage,
            };
          }
          return row;
        });

        toast.success(
          updated > 0
            ? `Valores aplicados a ${updated} fila(s).`
            : "No había filas por actualizar.",
        );
        return next;
      });
    },
    [
      defaults.confidencialidad,
      defaults.tipoDocumental,
      pushUndoSnapshot,
      selectedIds,
      setRows,
    ],
  );

  const handleToggleSelectRow = useCallback((rowId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  }, [setSelectedIds]);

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
    handleApplyDefaults,
    handleToggleSelectRow,
    handleToggleSelectAllVisible,
    handleRemoveRow,
    handleRemoveSelected,
    handleClearCompleted,
  };
}
