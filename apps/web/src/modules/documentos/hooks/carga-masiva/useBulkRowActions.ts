import { useCallback, type Dispatch, type SetStateAction } from "react";
import { toast } from "@/lib/toast";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import {
  applyCellValueToRow,
  deriveTitleFromFileName,
  nextBulkRowId,
} from "../../utils/carga-masiva.utils";
import { carpetasDe, rutaDe } from "../../utils/archivos-carpeta";
import { leerDatosDeArchivo } from "../../utils/carga-masiva.utils/leerDatosDeArchivo";
import type { BulkGrid } from "./useBulkGrid";

interface Params {
  grid: BulkGrid;
  setBannerError: Dispatch<SetStateAction<string | null>>;
}

export function useBulkRowActions({ grid, setBannerError }: Params) {
  const { setRows, selectedIds, setSelectedIds } = grid;

  const handleFilesAdded = useCallback(
    (incomingFiles: File[]) => {
      setBannerError(null);
      // Con carpetas, dos subcarpetas pueden repetir nombre y tamaño.
      const claveDe = (f: File) =>
        `${rutaDe(f)}::${f.size}::${f.lastModified}`;

      setRows((prev) => {
        const existingKeys = new Set(prev.map((r) =>
            // El borrador guarda las carpetas aparte: el archivo las pierde.
            r.carpetas?.length
              ? `${[...r.carpetas, r.file.name].join("/")}::${r.file.size}::${r.file.lastModified}`
              : claveDe(r.file),
          ),);
        const added: BulkRowItem[] = [];
        let skipped = 0;

        for (const file of incomingFiles) {
          const key = claveDe(file);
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
            carpetas: carpetasDe(file),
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
          return [...prev, ...added];
        }
        return prev;
      });

      // Igual que el formulario: completa la fila con las propiedades del archivo.
      // De a uno: leer muchos archivos a la vez congela la pestaña.
      void (async () => {
        for (const file of incomingFiles) {
          const datos = await leerDatosDeArchivo(file);
          if (!datos) continue;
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
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      })();
    },
    [setBannerError, setRows],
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

  /** A las filas marcadas o, si no hay ninguna, a todas las editables. */
  const handleApplyValue = useCallback(
    (col: BulkColumnDef, value: string) => {
      setRows((prev) =>
        prev.map((row) => {
          const fuera = selectedIds.size > 0 && !selectedIds.has(row.id);
          if (fuera || row.status === "success") return row;
          return applyCellValueToRow(row, col, value);
        }),
      );
      toast.success(`"${col.label}" aplicado.`);
    },
    [selectedIds, setRows],
  );

  const handleRemoveRow = useCallback(
    (rowId: string) => {
      setRows((prev) => {
        return prev.filter((r) => r.id !== rowId);
      });
      setSelectedIds((prev) => {
        if (!prev.has(rowId)) return prev;
        const next = new Set(prev);
        next.delete(rowId);
        return next;
      });
    },
    [setRows, setSelectedIds],
  );

  const handleRemoveSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    setRows((prev) => {
      return prev.filter(
        (r) =>
          !selectedIds.has(r.id) ||
          r.status === "success" ||
          r.status === "uploading",
      );
    });
    setSelectedIds(new Set());
  }, [selectedIds, setRows, setSelectedIds]);

  const handleClearCompleted = useCallback(() => {
    setRows((prev) => {
      return prev.filter((r) => r.status !== "success");
    });
  }, [setRows]);

  return {
    handleFilesAdded,
    handleCellChange,
    handleApplyValue,
    handleRemoveRow,
    handleRemoveSelected,
    handleClearCompleted,
  };
}
