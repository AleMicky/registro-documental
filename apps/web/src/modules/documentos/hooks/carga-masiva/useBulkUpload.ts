import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { createDocumento } from "../../services";
import type {
  BulkDefaults,
  CreateDocumentoPayload,
  SelectedSpaceFolder,
} from "../../types";
import {
  buildCreatePayloadFromRow,
  type validateBulkRows,
} from "../../utils/carga-masiva.utils";
import { documentosKeys } from "../documentos.keys";
import type { BulkHistory } from "./useBulkHistory";

interface Params {
  grid: BulkHistory;
  errorsMap: ReturnType<typeof validateBulkRows>;
  defaults: BulkDefaults;
  metadatosPayload: Partial<CreateDocumentoPayload>;
  camposVisibles: string[];
  selectedFolder: SelectedSpaceFolder | null;
  uploadDisabledReason: string | null;
  isUploading: boolean;
  setIsUploading: Dispatch<SetStateAction<boolean>>;
  setBannerError: Dispatch<SetStateAction<string | null>>;
}

/** Cola secuencial de registro del lote, con detención y reintento. */
export function useBulkUpload({
  grid,
  errorsMap,
  defaults,
  metadatosPayload,
  camposVisibles,
  selectedFolder,
  uploadDisabledReason,
  isUploading,
  setIsUploading,
  setBannerError,
}: Params) {
  const queryClient = useQueryClient();
  const { rows, setRows, setSelectedIds } = grid;
  const [isStopping, setIsStopping] = useState(false);
  const stopRequestedRef = useRef(false);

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
      let sinSincronizar = 0;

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
              camposVisibles,
              selectedFolder,
              defaultComment: defaults.comment,
            });
            const created = await createDocumento({
              ...payload,
              ...metadatosPayload,
            });
            uploadedOk += 1;
            if (created.alfrescoSyncPendiente) sinSincronizar += 1;

            setRows((prev) =>
              prev.map((r) =>
                r.id === targetRow.id
                  ? {
                      ...r,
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
        }

        if (sinSincronizar > 0) {
          toast.warning(
            "Alfresco no recibió algunos metadatos",
            `${sinSincronizar} documento(s) se guardaron sin sincronizar. Reintente desde la lista.`,
          );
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
      defaults.comment,
      camposVisibles,
      errorsMap,
      isUploading,
      metadatosPayload,
      queryClient,
      rows,
      selectedFolder,
      setBannerError,
      setIsUploading,
      setRows,
      setSelectedIds,
      uploadDisabledReason,
    ],
  );

  const stopUpload = useCallback(() => {
    stopRequestedRef.current = true;
    setIsStopping(true);
  }, []);

  return { isStopping, runUploadQueue, stopUpload };
}
