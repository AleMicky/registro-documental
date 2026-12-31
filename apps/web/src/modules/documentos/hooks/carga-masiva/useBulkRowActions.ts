import { useCallback, type Dispatch, type SetStateAction } from "react";
import { toast } from "@/lib/toast";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import {
  applyCellValueToRow,
  celdaVacia,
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
  const { rows, setRows, cambiarRows, selectedIds, setSelectedIds } = grid;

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
            `Se omitieron ${skipped} archivo(s) duplicado(s) que ya estaban en el lote.`,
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

  /** A las filas marcadas; con soloVacias no reemplaza lo ya completado. */
  const handleApplyValue = useCallback(
    (col: BulkColumnDef, value: string, soloVacias: boolean) => {
      const destino = new Set(
        rows
          .filter(
            (row) =>
              selectedIds.has(row.id) &&
              row.status !== "success" &&
              (!soloVacias || celdaVacia(row, col)),
          )
          .map((row) => row.id),
      );
      if (destino.size === 0) {
        toast.info(
          `Las filas marcadas ya tienen "${col.label}"`,
          "Desmarca «Solo vacías» si quieres reemplazarlo.",
        );
        return;
      }
      cambiarRows(`«${col.label}» en ${destino.size} fila(s)`, (prev) =>
        prev.map((row) =>
          destino.has(row.id) ? applyCellValueToRow(row, col, value) : row,
        ),
      );
      toast.success(`"${col.label}" aplicado a ${destino.size} fila(s).`);
    },
    [cambiarRows, rows, selectedIds],
  );

  const quitar = useCallback(
    (ids: Set<string>, texto: string) => {
      cambiarRows(texto, (prev) => prev.filter((r) => !ids.has(r.id)));
      setSelectedIds((prev) => new Set([...prev].filter((id) => !ids.has(id))));
    },
    [cambiarRows, setSelectedIds],
  );

  const handleRemoveRow = useCallback(
    (rowId: string) => quitar(new Set([rowId]), "1 archivo quitado"),
    [quitar],
  );

  const handleRemoveSelected = useCallback(() => {
    const ids = new Set(
      rows
        .filter(
          (r) =>
            selectedIds.has(r.id) &&
            r.status !== "success" &&
            r.status !== "uploading",
        )
        .map((r) => r.id),
    );
    if (ids.size > 0) quitar(ids, `${ids.size} archivo(s) quitados`);
  }, [quitar, rows, selectedIds]);

  const handleClearCompleted = useCallback(
    () =>
      cambiarRows("Registradas quitadas de la lista", (prev) =>
        prev.filter((r) => r.status !== "success"),
      ),
    [cambiarRows],
  );

  return {
    handleClearCompleted,
    handleFilesAdded,
    handleCellChange,
    handleApplyValue,
    handleRemoveRow,
    handleRemoveSelected,
  };
}
