import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FileSpreadsheet, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ConfirmDialog, ErrorAlert, PageContainer } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useAlfrescoFolderPermissions } from "@/modules/alfresco";
import {
  useMetadatosCamposQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";
import {
  CargaMasivaDropzone,
  CargaMasivaProgressBar,
  CargaMasivaSpreadsheet,
  CargaMasivaToolbar,
} from "../components/carga-masiva";
import { documentosKeys } from "../hooks";
import { createDocumento } from "../services";
import type {
  BulkColumnDef,
  BulkDefaults,
  BulkDestinationMode,
  BulkFilterMode,
  BulkRowItem,
  CargaMasivaLocationState,
  SelectedSpaceFolder,
} from "../types";
import {
  applyCellValueToRow,
  buildBulkColumns,
  buildCreatePayloadFromRow,
  coercePastedCellValue,
  deriveTitleFromFileName,
  downloadTextFile,
  exportBulkRowsToCsv,
  extractMetaClave,
  isColumnApplicableToRow,
  isMetaColumnKey,
  nextBulkRowId,
  parseClipboardGrid,
  parseCsvMatrix,
  validateBulkRows,
} from "../utils/carga-masiva.utils";

const MAX_UNDO_HISTORY = 15;

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function CargaMasivaPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const locationState = (location.state ??
    null) as CargaMasivaLocationState | null;

  const [destinationMode, setDestinationMode] = useState<BulkDestinationMode>(
    () => (locationState?.targetFolder ? "folder" : "expediente"),
  );
  const [commonExpedienteId, setCommonExpedienteId] = useState<string>(
    () => locationState?.expedienteId ?? "",
  );
  const [selectedFolder, setSelectedFolder] =
    useState<SelectedSpaceFolder | null>(
      () => locationState?.targetFolder ?? null,
    );

  const [defaults, setDefaults] = useState<BulkDefaults>({
    tipoDocumental: "",
    confidencialidad: "",
    comment: "",
  });

  const [rows, setRows] = useState<BulkRowItem[]>([]);
  const [history, setHistory] = useState<BulkRowItem[][]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [showMetadatos, setShowMetadatos] = useState(true);
  const [filterMode, setFilterMode] = useState<BulkFilterMode>("all");
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const stopRequestedRef = useRef(false);

  const expedientesQuery = useExpedientesSelectorQuery();
  const tiposQuery = useTiposDocumentalesQuery(true);
  const metadatosCamposQuery = useMetadatosCamposQuery({ soloActivos: true });

  const folderPermissionsQuery = useAlfrescoFolderPermissions(
    selectedFolder?.folderId ?? null,
    selectedFolder?.siteId ?? null,
    destinationMode === "folder",
  );

  const expedientes = useMemo(
    () => expedientesQuery.data?.data ?? [],
    [expedientesQuery.data?.data],
  );
  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const allCampos = useMemo(
    () => metadatosCamposQuery.data ?? [],
    [metadatosCamposQuery.data],
  );

  const columns = useMemo(
    () =>
      buildBulkColumns({
        destinationMode,
        rows,
        defaultTipoDocumental: defaults.tipoDocumental,
        allCampos,
        tipos,
        showMetadatos,
      }),
    [
      allCampos,
      defaults.tipoDocumental,
      destinationMode,
      rows,
      showMetadatos,
      tipos,
    ],
  );

  const metaColumnsCount = useMemo(
    () =>
      buildBulkColumns({
        destinationMode,
        rows,
        defaultTipoDocumental: defaults.tipoDocumental,
        allCampos,
        tipos,
        showMetadatos: true,
      }).filter((c) => c.kind === "meta").length,
    [allCampos, defaults.tipoDocumental, destinationMode, rows, tipos],
  );

  const errorsMap = useMemo(
    () =>
      validateBulkRows({
        rows,
        allCampos,
        tipos,
        expedientes,
        destinationMode,
      }),
    [allCampos, destinationMode, expedientes, rows, tipos],
  );

  const counts = useMemo(() => {
    let pending = 0;
    let validationErrorRows = 0;
    let success = 0;
    let failed = 0;

    for (const row of rows) {
      if (row.status === "success") {
        success += 1;
      } else if (row.status === "error") {
        failed += 1;
      } else {
        pending += 1;
        if (errorsMap[row.id]) {
          validationErrorRows += 1;
        }
      }
    }

    return { pending, validationErrorRows, success, failed };
  }, [errorsMap, rows]);

  const visibleRows = useMemo(() => {
    if (filterMode === "all") return rows;
    if (filterMode === "pending") {
      return rows.filter(
        (r) => r.status === "pending" || r.status === "uploading",
      );
    }
    if (filterMode === "success") {
      return rows.filter((r) => r.status === "success");
    }
    return rows.filter((r) => r.status === "error" || Boolean(errorsMap[r.id]));
  }, [errorsMap, filterMode, rows]);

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
            metadatos: {},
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
    [],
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
    ],
  );

  const handleFillDown = useCallback(
    (
      visibleRowIndex: number,
      colIndex: number,
      targetScope: "below" | "selected",
    ) => {
      const sourceRow = visibleRows[visibleRowIndex];
      const col = columns[colIndex];
      if (!sourceRow || !col) return;

      const sourceValue = isMetaColumnKey(col.key)
        ? sourceRow.metadatos[extractMetaClave(col.key)]
        : sourceRow[col.key];

      const targetRowIds = new Set<string>();
      if (targetScope === "selected" && selectedIds.size > 0) {
        for (const id of selectedIds) {
          if (id !== sourceRow.id) targetRowIds.add(id);
        }
      } else {
        for (let i = visibleRowIndex + 1; i < visibleRows.length; i += 1) {
          targetRowIds.add(visibleRows[i].id);
        }
      }

      if (targetRowIds.size === 0) {
        toast.info("No hay filas destino para rellenar.");
        return;
      }

      setRows((prev) => {
        pushUndoSnapshot(prev);
        let filled = 0;

        const next = prev.map((row) => {
          if (!targetRowIds.has(row.id)) return row;
          if (row.status === "success" || row.status === "uploading") {
            return row;
          }
          if (!isColumnApplicableToRow(col, row)) return row;
          filled += 1;
          return applyCellValueToRow(row, col, sourceValue ?? "");
        });

        if (filled > 0) {
          toast.success(
            `Columna "${col.label}" replicada en ${filled} fila(s).`,
          );
        }
        return next;
      });
    },
    [columns, pushUndoSnapshot, selectedIds, visibleRows],
  );

  const handlePasteGrid = useCallback(
    (
      visibleRowIndex: number,
      colIndex: number,
      rawClipboardText: string,
    ): boolean => {
      const matrix = parseClipboardGrid(rawClipboardText);
      if (matrix.length === 0) return false;

      const updatesByRowId = new Map<
        string,
        Array<{ col: BulkColumnDef; value: unknown }>
      >();
      let cellsCount = 0;

      for (let rOffset = 0; rOffset < matrix.length; rOffset += 1) {
        const targetVisibleRow = visibleRows[visibleRowIndex + rOffset];
        if (!targetVisibleRow) break;
        if (
          targetVisibleRow.status === "success" ||
          targetVisibleRow.status === "uploading"
        ) {
          continue;
        }

        const line = matrix[rOffset];
        for (let cOffset = 0; cOffset < line.length; cOffset += 1) {
          const targetCol = columns[colIndex + cOffset];
          if (!targetCol) break;

          const coerced = coercePastedCellValue({
            raw: line[cOffset],
            col: targetCol,
            tipos,
            expedientes,
          });

          const list = updatesByRowId.get(targetVisibleRow.id) ?? [];
          list.push({ col: targetCol, value: coerced });
          updatesByRowId.set(targetVisibleRow.id, list);
          cellsCount += 1;
        }
      }

      if (updatesByRowId.size === 0) return false;

      setRows((prev) => {
        pushUndoSnapshot(prev);
        return prev.map((row) => {
          const rowUpdates = updatesByRowId.get(row.id);
          if (!rowUpdates) return row;

          let nextRow = row;
          for (const { col, value } of rowUpdates) {
            if (!isColumnApplicableToRow(col, nextRow)) continue;
            nextRow = applyCellValueToRow(nextRow, col, value);
          }
          return nextRow;
        });
      });

      toast.success(`Se pegaron ${cellsCount} celda(s) desde el portapapeles.`);
      return true;
    },
    [columns, expedientes, pushUndoSnapshot, tipos, visibleRows],
  );

  const handleExportCsv = useCallback(() => {
    if (rows.length === 0) return;
    const csv = exportBulkRowsToCsv({ rows, columns, expedientes });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(csv, `carga-masiva-documentos-${stamp}.csv`);
    toast.success("Plantilla CSV exportada para Excel.");
  }, [columns, expedientes, rows]);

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
                normalizeHeader(c.label) === norm ||
                (isMetaColumnKey(c.key) &&
                  normalizeHeader(extractMetaClave(c.key)) === norm),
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
                const targetName = csvLine[fileNameColIndex].trim().toLowerCase();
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
              // Aplicar tipoDocumental primero si viene en el CSV, para que apliquen sus metadatos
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
                  expedientes,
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
    [columns, expedientes, pushUndoSnapshot, tipos],
  );

  const handleToggleSelectRow = useCallback((rowId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  }, []);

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
    [visibleRows],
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
    [pushUndoSnapshot],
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
  }, [pushUndoSnapshot, selectedIds]);

  const handleClearCompleted = useCallback(() => {
    setRows((prev) => {
      pushUndoSnapshot(prev);
      return prev.filter((r) => r.status !== "success");
    });
  }, [pushUndoSnapshot]);

  const uploadDisabledReason = useMemo(() => {
    if (destinationMode === "folder") {
      if (!selectedFolder) return "Seleccione una carpeta destino en Alfresco";
      if (folderPermissionsQuery.isFetching) {
        return "Verificando permisos de carpeta...";
      }
      if (folderPermissionsQuery.isError) {
        return "No se pudieron verificar los permisos de la carpeta";
      }
      if (!folderPermissionsQuery.data?.canUpload) {
        return (
          folderPermissionsQuery.data?.reason ||
          "Sin permiso de carga en la carpeta seleccionada"
        );
      }
    }
    return null;
  }, [
    destinationMode,
    folderPermissionsQuery.data?.canUpload,
    folderPermissionsQuery.data?.reason,
    folderPermissionsQuery.isError,
    folderPermissionsQuery.isFetching,
    selectedFolder,
  ]);

  const runUploadQueue = useCallback(
    async (mode: "pending" | "retry_failed") => {
      if (isUploading || uploadDisabledReason) return;

      const targets = rows.filter((row) => {
        if (mode === "retry_failed") {
          return row.status === "error" && !errorsMap[row.id];
        }
        return row.status === "pending" && !errorsMap[row.id];
      });

      if (targets.length === 0) {
        toast.warning(
          "Sin filas listas para subir",
          "Corrige los errores de validación antes de continuar.",
        );
        return;
      }

      setBannerError(null);
      stopRequestedRef.current = false;
      setIsStopping(false);
      setIsUploading(true);

      let uploadedOk = 0;
      let uploadedFail = 0;

      try {
        for (const targetRow of targets) {
          if (stopRequestedRef.current) break;

          setRows((prev) =>
            prev.map((r) =>
              r.id === targetRow.id
                ? { ...r, status: "uploading", errorMessage: null }
                : r,
            ),
          );

          try {
            const payload = buildCreatePayloadFromRow({
              row: targetRow,
              destinationMode,
              commonExpedienteId,
              selectedFolder,
              defaultComment: defaults.comment,
              allCampos,
              tipos,
            });
            const created = await createDocumento(payload);
            uploadedOk += 1;

            setRows((prev) =>
              prev.map((r) =>
                r.id === targetRow.id
                  ? {
                      ...r,
                      codigo: created.codigo ?? r.codigo,
                      status: "success",
                      errorMessage: null,
                      createdDocumento: created,
                    }
                  : r,
              ),
            );
            setSelectedIds((prev) => {
              if (!prev.has(targetRow.id)) return prev;
              const next = new Set(prev);
              next.delete(targetRow.id);
              return next;
            });
          } catch (error) {
            uploadedFail += 1;
            const message = getApiErrorMessage(error);
            setRows((prev) =>
              prev.map((r) =>
                r.id === targetRow.id
                  ? { ...r, status: "error", errorMessage: message }
                  : r,
              ),
            );
          }
        }
      } finally {
        setIsUploading(false);
        setIsStopping(false);

        if (uploadedOk > 0) {
          await queryClient.invalidateQueries({ queryKey: documentosKeys.all });
          await queryClient.invalidateQueries({
            queryKey: ["catalogos", "correlativos"],
          });
        }

        if (stopRequestedRef.current) {
          toast.warning(
            "Carga detenida",
            `Se registraron ${uploadedOk} documento(s) antes de detener.`,
          );
        } else if (uploadedFail === 0 && uploadedOk > 0) {
          toast.success(
            "Carga masiva completada",
            `Se registraron ${uploadedOk} documento(s) correctamente.`,
          );
        } else if (uploadedOk > 0 && uploadedFail > 0) {
          const msg = `Se registraron ${uploadedOk} documento(s) y fallaron ${uploadedFail}. Puedes editar las filas con error y reintentar.`;
          setBannerError(msg);
          toast.warning("Carga completada con errores", msg);
        } else if (uploadedFail > 0) {
          const msg = `No se pudieron registrar los ${uploadedFail} documento(s) del lote. Revisa el estado de cada fila.`;
          setBannerError(msg);
          toast.error("Error en la carga masiva", msg);
        }
      }
    },
    [
      allCampos,
      commonExpedienteId,
      defaults.comment,
      destinationMode,
      errorsMap,
      isUploading,
      queryClient,
      rows,
      selectedFolder,
      tipos,
      uploadDisabledReason,
    ],
  );

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      {/* Cabecera compacta */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="inline-flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground">
              <FileSpreadsheet className="size-5 text-primary" />
              Carga masiva de documentos
            </h1>
            {rows.length > 0 && (
              <Badge
                variant="secondary"
                className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
              >
                {rows.length} archivo(s)
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Edita fichas y metadatos dinámicos en formato hoja de cálculo, pega
            bloques desde Excel y registra el lote secuencialmente en Alfresco y
            PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rows.length > 0 && !isUploading && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 px-2.5 text-xs text-destructive hover:text-destructive"
              onClick={() => setConfirmClearAll(true)}
            >
              <Trash2 className="size-3.5" />
              Vaciar grilla
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 px-3 text-xs"
            onClick={() => navigate("/documentos")}
          >
            <ArrowLeft className="size-3.5" />
            Ir a documentos
          </Button>
        </div>
      </div>

      {bannerError && (
        <ErrorAlert
          message={bannerError}
          onDismiss={() => setBannerError(null)}
        />
      )}

      {/* Configuración de destino, valores por defecto y CSV */}
      <CargaMasivaToolbar
        destinationMode={destinationMode}
        commonExpedienteId={commonExpedienteId}
        selectedFolder={selectedFolder}
        folderPermissions={folderPermissionsQuery.data}
        isCheckingPermissions={folderPermissionsQuery.isFetching}
        permissionsError={
          folderPermissionsQuery.isError
            ? getApiErrorMessage(folderPermissionsQuery.error)
            : null
        }
        defaults={defaults}
        expedientes={expedientes}
        tipos={tipos}
        showMetadatos={showMetadatos}
        metaColumnsCount={metaColumnsCount}
        hasRows={rows.length > 0}
        selectedCount={selectedIds.size}
        canUndo={history.length > 0}
        isUploading={isUploading}
        onDestinationModeChange={setDestinationMode}
        onCommonExpedienteChange={setCommonExpedienteId}
        onSelectFolder={setSelectedFolder}
        onDefaultsChange={setDefaults}
        onApplyDefaults={handleApplyDefaults}
        onToggleMetadatos={() => setShowMetadatos((prev) => !prev)}
        onExportCsv={handleExportCsv}
        onImportCsvFile={handleImportCsvFile}
        onUndo={handleUndo}
      />

      {rows.length === 0 ? (
        <CargaMasivaDropzone
          disabled={isUploading}
          onFilesAdded={handleFilesAdded}
        />
      ) : (
        <>
          <CargaMasivaDropzone
            compact
            disabled={isUploading}
            onFilesAdded={handleFilesAdded}
          />

          <CargaMasivaProgressBar
            totalCount={rows.length}
            pendingCount={counts.pending}
            validationErrorRowsCount={counts.validationErrorRows}
            successCount={counts.success}
            failedCount={counts.failed}
            isUploading={isUploading}
            isStopping={isStopping}
            uploadDisabledReason={uploadDisabledReason}
            filterMode={filterMode}
            onFilterModeChange={setFilterMode}
            onStartUpload={() => void runUploadQueue("pending")}
            onStopUpload={() => {
              stopRequestedRef.current = true;
              setIsStopping(true);
            }}
            onRetryFailed={() => void runUploadQueue("retry_failed")}
            onClearCompleted={handleClearCompleted}
          />

          <CargaMasivaSpreadsheet
            rows={visibleRows}
            columns={columns}
            errorsMap={errorsMap}
            selectedIds={selectedIds}
            tipos={tipos}
            expedientes={expedientes}
            isUploading={isUploading}
            onToggleSelectRow={handleToggleSelectRow}
            onToggleSelectAllVisible={handleToggleSelectAllVisible}
            onCellChange={handleCellChange}
            onRemoveRow={handleRemoveRow}
            onRemoveSelected={handleRemoveSelected}
            onFillDown={handleFillDown}
            onPasteGrid={handlePasteGrid}
          />
        </>
      )}

      <ConfirmDialog
        open={confirmClearAll}
        title="Vaciar toda la grilla"
        description="Se quitarán todas las filas de la hoja de carga masiva. Los documentos ya registrados permanecerán guardados en el sistema."
        confirmLabel="Vaciar"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => {
          pushUndoSnapshot(rows);
          setRows([]);
          setSelectedIds(new Set());
          setBannerError(null);
          setConfirmClearAll(false);
        }}
      />
    </PageContainer>
  );
}
