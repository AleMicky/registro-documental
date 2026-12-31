import { useEffect } from "react";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import { ejecutarColaDeSugerencias } from "../../services/sugerencias-ia-cola";
import { filasPorSugerir } from "../../utils/carga-masiva.utils/sugerencia-fila";
import { useIaHabilitada } from "../useIaHabilitada";

/** La IA empieza a leer apenas se agregan archivos, sin esperar al botón. */
export function useLecturaAdelantada(activa: boolean) {
  const habilitada = useIaHabilitada();
  const rows = useCargaMasivaStore((s) => s.rows);
  const folderId = useCargaMasivaStore((s) => s.selectedFolder?.folderId);
  const pausada = useCargaMasivaStore((s) => s.iaPausada);
  const leyendo = useCargaMasivaStore((s) => Boolean(s.ia?.control));

  useEffect(() => {
    if (!activa || !habilitada || !folderId || pausada || leyendo) return;
    void ejecutarColaDeSugerencias(
      filasPorSugerir(rows, new Set(), folderId),
      folderId,
    );
  }, [activa, habilitada, rows, folderId, pausada, leyendo]);
}
