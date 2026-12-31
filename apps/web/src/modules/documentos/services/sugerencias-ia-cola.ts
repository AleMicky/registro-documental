import axios from "axios";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import type { BulkRowItem } from "../types";
import type { ValorSugerido } from "../types/sugerencias-ia.types";
import { avisarEnEscritorio } from "../utils/aviso-escritorio";
import { aplicarSugerenciaAFila } from "../utils/carga-masiva.utils/sugerencia-fila";
import { sugerirMetadatos } from "./sugerencias-ia.service";

const store = useCargaMasivaStore;

/** El archivo no se pudo leer; con cualquier otro fallo no sirve seguir. */
const esDelDocumento = (error: unknown) =>
  axios.isAxiosError(error) &&
  [400, 413, 422, 502].includes(error.response?.status ?? 0);

/**
 * Lee las filas de a una, porque el modelo atiende un documento a la vez.
 * Sigue aunque se cambie de pantalla.
 */
export async function ejecutarColaDeSugerencias(
  targets: BulkRowItem[],
  folderId?: string,
) {
  const { ia, isUploading } = store.getState();
  if (ia?.control || isUploading || targets.length === 0) return;

  const control = new AbortController();
  const total = targets.length;
  let hechos = 0;
  let leidos = 0;
  const avanzar = (activo: boolean) =>
    store.setState({ ia: { control: activo ? control : null, hechos, total } });
  // Al detener, vaciar el lote o cerrar sesión esta tanda deja de valer.
  const sigue = () => store.getState().ia?.control === control;
  const guardar = (id: string, valores: Record<string, ValorSugerido> | null) =>
    store
      .getState()
      .setRows((prev) =>
        prev.map((r) =>
          r.id === id ? aplicarSugerenciaAFila(r, valores, folderId) : r,
        ),
      );
  avanzar(true);

  for (const { id, file } of targets) {
    // Otra carpeta pide otros campos: se vuelve a empezar con ella.
    if (store.getState().selectedFolder?.folderId !== folderId) {
      avanzar(false);
      return;
    }
    if (store.getState().rows.some((r) => r.id === id)) {
      try {
        const { valores } = await sugerirMetadatos({
          file,
          parentFolderId: folderId,
          signal: control.signal,
        });
        if (!sigue()) return;
        guardar(id, valores);
        leidos += 1;
      } catch (error) {
        if (!sigue()) return;
        if (!esDelDocumento(error)) {
          // En pausa, para no insistir solo contra un servicio caído.
          store.setState({ iaPausada: true });
          avanzar(false);
          toast.error("La IA no pudo continuar", getApiErrorMessage(error));
          return;
        }
        guardar(id, null);
      }
    }
    hechos += 1;
    avanzar(true);
  }

  avanzar(false);
  const mensaje = `Se leyeron ${leidos} de ${total} documento(s). Revisa lo propuesto antes de registrar.`;
  toast.success("La IA terminó", mensaje);
  avisarEnEscritorio("La IA terminó", mensaje);
}

/** Lo ya propuesto se conserva; no se reanuda hasta que se pida. */
export function detenerSugerencias() {
  const { ia } = store.getState();
  if (!ia?.control) return;
  store.setState({ ia: { ...ia, control: null }, iaPausada: true });
  ia.control.abort();
}
