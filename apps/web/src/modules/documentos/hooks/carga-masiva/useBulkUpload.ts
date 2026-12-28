import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import { ejecutarColaDeCarga } from "../../services/carga-masiva-cola";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { pedirPermisoDeAvisos } from "../../utils/aviso-escritorio";
import {
  filasARegistrar,
  type validateBulkRows,
} from "../../utils/carga-masiva.utils";

interface Params {
  rows: BulkRowItem[];
  errorsMap: ReturnType<typeof validateBulkRows>;
  columns: BulkColumnDef[];
  uploadDisabledReason: string | null;
}

/** Arranque y detención de la cola de registro. */
export function useBulkUpload({
  rows,
  errorsMap,
  columns,
  uploadDisabledReason,
}: Params) {
  const queryClient = useQueryClient();
  const isStopping = useCargaMasivaStore((s) => s.isStopping);

  const runUploadQueue = async (mode: "pending" | "retry_failed") => {
    if (uploadDisabledReason) return;

    const targets = filasARegistrar(rows, errorsMap, mode);
    if (targets.length === 0) {
      toast.warning(
        "Sin filas listas para subir",
        "Corrige los errores de validación antes de continuar.",
      );
      return;
    }

    pedirPermisoDeAvisos();
    await ejecutarColaDeCarga({
      targets,
      columns,
      selectedFolder: useCargaMasivaStore.getState().selectedFolder,
      queryClient,
    });
  };

  const stopUpload = () => useCargaMasivaStore.setState({ isStopping: true });

  return { isStopping, runUploadQueue, stopUpload };
}
