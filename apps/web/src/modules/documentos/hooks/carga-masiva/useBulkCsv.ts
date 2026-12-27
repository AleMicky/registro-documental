import { useNivelesDocumento } from "@/modules/documentos/hooks/useNivelesDocumento";
import { useCallback } from "react";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type { BulkColumnDef } from "../../types";
import {
  applyCellValueToRow,
  coercePastedCellValue,
  downloadTextFile,
  exportBulkRowsToCsv,
  isColumnApplicableToRow,
  parseCsvMatrix,
} from "../../utils/carga-masiva.utils";
import type { BulkHistory } from "./useBulkHistory";

interface Params {
  grid: BulkHistory;
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
}

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function useBulkCsv({ grid, columns, tipos }: Params) {
  const { rows, setRows, pushUndoSnapshot } = grid;

  const { opciones: niveles } = useNivelesDocumento();
  const handleExportCsv = useCallback(() => {
    if (rows.length === 0) return;
    const csv = exportBulkRowsToCsv({ rows, columns });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(csv, `carga-masiva-documentos-${stamp}.csv`);
    toast.success("Plantilla CSV exportada para Excel.");
  }, [columns, rows]);

  const handleImportCsvFile = useCallback(
    (file: File) => {
      void (async () => {
        try {
          const text = await file.text();
          const matrix = parseCsvMatrix(text);
          if (matrix.length < 2) {
            toast.error(
              "CSV vacío",
              "El archivo debe incluir encabezados y al menos una fila de datos.",
            );
            return;
          }

          const rawHeaders = matrix[0];
          const dataRows = matrix.slice(1);

          const colByIndex = new Map<number, BulkColumnDef>();
          let fileNameColIndex = -1;

          for (let idx = 0; idx < rawHeaders.length; idx += 1) {
            const norm = normalizeHeader(rawHeaders[idx]);
            if (
              norm === "archivo" ||
              norm === "nombrearchivo" ||
              norm === "file"
            ) {
              fileNameColIndex = idx;
              continue;
            }
            const matchedCol = columns.find(
              (c) =>
                normalizeHeader(c.key) === norm ||
                normalizeHeader(c.label) === norm,
            );
            if (matchedCol) {
              colByIndex.set(idx, matchedCol);
            }
          }

          if (colByIndex.size === 0) {
            toast.error(
              "Columnas no reconocidas",
              "Exporta primero la plantilla CSV para usar los encabezados compatibles.",
            );
            return;
          }

          setRows((prev) => {
            pushUndoSnapshot(prev);
            const next = [...prev];
            let matchedCount = 0;

            for (let i = 0; i < dataRows.length; i += 1) {
              const csvLine = dataRows[i];
              let targetIndex = -1;

              if (fileNameColIndex >= 0 && csvLine[fileNameColIndex]) {
                const targetName = csvLine[fileNameColIndex]
                  .trim()
                  .toLowerCase();
                targetIndex = next.findIndex(
                  (r) =>
                    r.status !== "success" &&
                    r.file.name.toLowerCase() === targetName,
                );
              } else if (i < next.length && next[i].status !== "success") {
                targetIndex = i;
              }

              if (targetIndex < 0) continue;

              let updatedRow = next[targetIndex];
              const orderedEntries = Array.from(colByIndex.entries()).sort(
                ([, a], [, b]) =>
                  a.key === "tipoDocumental"
                    ? -1
                    : b.key === "tipoDocumental"
                      ? 1
                      : 0,
              );

              for (const [colIdx, col] of orderedEntries) {
                const rawVal = csvLine[colIdx];
                if (rawVal === undefined) continue;
                if (!isColumnApplicableToRow(col, updatedRow)) continue;
                const coerced = coercePastedCellValue({
                  raw: rawVal,
                  col,
                  tipos,
                  niveles,
                });
                updatedRow = applyCellValueToRow(updatedRow, col, coerced);
              }

              next[targetIndex] = updatedRow;
              matchedCount += 1;
            }

            if (matchedCount > 0) {
              toast.success(
                `Se actualizaron ${matchedCount} fila(s) desde "${file.name}".`,
              );
            } else {
              toast.warning(
                "Sin coincidencias",
                "Ninguna fila del CSV coincidió con los archivos cargados en la grilla.",
              );
            }

            return next;
          });
        } catch (err) {
          toast.error("No se pudo leer el CSV", getApiErrorMessage(err));
        }
      })();
    },
    [columns, pushUndoSnapshot, setRows, tipos, niveles],
  );

  return { handleExportCsv, handleImportCsvFile };
}
