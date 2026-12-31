import { Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import { useIaHabilitada } from "../../hooks/useIaHabilitada";
import {
  detenerSugerencias,
  ejecutarColaDeSugerencias,
} from "../../services/sugerencias-ia-cola";
import type { BulkRowItem } from "../../types";
import { pedirPermisoDeAvisos } from "../../utils/aviso-escritorio";
import { contar } from "../../utils/carga-masiva.utils/contar";
import { filasPorSugerir } from "../../utils/carga-masiva.utils/sugerencia-fila";

interface Props {
  visibleRows: BulkRowItem[];
  selectedIds: Set<string>;
}

/** Pide a la IA local los metadatos de varias filas y muestra el avance. */
export function CargaMasivaIa({ visibleRows, selectedIds }: Props) {
  const habilitada = useIaHabilitada();
  const ia = useCargaMasivaStore((s) => s.ia);
  const folderId = useCargaMasivaStore((s) => s.selectedFolder?.folderId);
  if (!habilitada) return null;

  const leyendo = Boolean(ia?.control);
  const porLeer = filasPorSugerir(visibleRows, selectedIds, folderId);
  const ilegibles = visibleRows.filter(
    (r) => r.ilegible && r.status !== "success",
  );
  const mensaje = leyendo
    ? `Leyendo ${ia!.hechos + 1} de ${ia!.total}. Puedes seguir editando.`
    : ia
      ? `La IA procesó ${ia.hechos} de ${ia.total}. Revisa lo propuesto antes de registrar.`
      : "La IA local lee cada archivo y propone sus datos. No cambia lo que ya escribiste.";

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/70 bg-muted/20 px-4 py-2">
      <div
        role="status"
        className="min-w-0 flex-1 basis-56 text-xs text-muted-foreground"
      >
        <p>{mensaje}</p>
        {ilegibles.length > 0 && (
          <p className="break-words">
            Complétalos a mano, no se pudieron leer: {" "}
            {ilegibles.map((r) => r.file.name).join(", ")}.
          </p>
        )}
      </div>
      {leyendo ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 px-2.5 text-xs"
          onClick={detenerSugerencias}
        >
          <Square className="size-3" />
          Detener
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 px-2.5 text-xs"
          disabled={porLeer.length === 0}
          title={
            porLeer.length === 0 ? "Marca filas para volver a leerlas" : undefined
          }
          onClick={() => {
            pedirPermisoDeAvisos();
            // Marcar filas repite solo esas; sin marcas se reanuda todo.
            if (selectedIds.size === 0) {
              useCargaMasivaStore.setState({ iaPausada: false });
            }
            void ejecutarColaDeSugerencias(porLeer, folderId);
          }}
        >
          <Sparkles className="size-3.5" />
          Sugerir con IA
          {porLeer.length > 0 && ` en ${contar(porLeer.length, "fila")}`}
        </Button>
      )}
    </div>
  );
}
