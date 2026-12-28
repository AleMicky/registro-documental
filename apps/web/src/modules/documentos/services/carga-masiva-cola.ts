import type { QueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import { documentosKeys } from "../hooks/documentos.keys";
import type { BulkColumnDef, BulkRowItem, SelectedSpaceFolder } from "../types";
import { buildCreatePayloadFromRow } from "../utils/carga-masiva.utils";
import { avisarEnEscritorio } from "../utils/aviso-escritorio";
import { createDocumento } from "./documentos.service";

interface Lote {
  targets: BulkRowItem[];
  columns: BulkColumnDef[];
  selectedFolder: SelectedSpaceFolder | null;
  queryClient: QueryClient;
}

const store = useCargaMasivaStore;

function actualizarFila(id: string, cambios: Partial<BulkRowItem>) {
  store
    .getState()
    .setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...cambios } : r)),
    );
}

/** Registra el lote de a un documento; sigue aunque se cambie de pantalla. */
export async function ejecutarColaDeCarga({
  targets,
  columns,
  selectedFolder,
  queryClient,
}: Lote) {
  if (store.getState().isUploading) return;

  store.setState({
    bannerError: null,
    isUploading: true,
    isStopping: false,
    resultadoSinVer: false,
    progreso: { hechos: 0, total: targets.length },
  });

  let ok = 0;
  let fallidos = 0;
  let sinSincronizar = 0;
  // Si se cierra sesión el lote se vacía y la cola debe cortar.
  const sigue = () => store.getState().isUploading;

  for (const target of targets) {
    if (!sigue() || store.getState().isStopping) break;
    actualizarFila(target.id, { status: "uploading", errorMessage: null });

    try {
      const created = await createDocumento(
        buildCreatePayloadFromRow({ row: target, selectedFolder, columns }),
      );
      ok += 1;
      if (created.alfrescoSyncPendiente) sinSincronizar += 1;
      actualizarFila(target.id, {
        status: "success",
        errorMessage: null,
        createdDocumento: created,
      });
      store.getState().setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(target.id);
        return next;
      });
    } catch (error) {
      fallidos += 1;
      actualizarFila(target.id, {
        status: "error",
        errorMessage: getApiErrorMessage(error),
      });
    }

    store.setState({
      progreso: { hechos: ok + fallidos, total: targets.length },
    });
  }

  if (ok > 0) {
    void queryClient.invalidateQueries({ queryKey: documentosKeys.all });
  }
  if (!sigue()) return;

  const detenida = store.getState().isStopping;
  store.setState({
    isUploading: false,
    isStopping: false,
    resultadoSinVer: true,
  });
  notificarResultado({ ok, fallidos, sinSincronizar, detenida });
}

function notificarResultado({
  ok,
  fallidos,
  sinSincronizar,
  detenida,
}: {
  ok: number;
  fallidos: number;
  sinSincronizar: number;
  detenida: boolean;
}) {
  if (sinSincronizar > 0) {
    toast.warning(
      "Alfresco no recibió algunos metadatos",
      `${sinSincronizar} documento(s) se guardaron sin sincronizar. Reintente desde la lista.`,
    );
  }

  let titulo = "Carga masiva completada";
  let mensaje = `Se registraron ${ok} documento(s) correctamente.`;

  if (detenida) {
    titulo = "Carga detenida";
    mensaje = `Se registraron ${ok} documento(s) antes de detener.`;
    toast.warning(titulo, mensaje);
  } else if (fallidos === 0) {
    toast.success(titulo, mensaje);
  } else if (ok > 0) {
    titulo = "Carga completada con errores";
    mensaje = `Se registraron ${ok} documento(s) y fallaron ${fallidos}. Puedes editar las filas con error y reintentar.`;
    store.setState({ bannerError: mensaje });
    toast.warning(titulo, mensaje);
  } else {
    titulo = "Error en la carga masiva";
    mensaje = `No se pudieron registrar los ${fallidos} documento(s) del lote. Revisa el estado de cada fila.`;
    store.setState({ bannerError: mensaje });
    toast.error(titulo, mensaje);
  }

  avisarEnEscritorio(titulo, mensaje);
}
