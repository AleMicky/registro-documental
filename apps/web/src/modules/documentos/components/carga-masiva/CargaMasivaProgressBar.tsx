import { Loader2 } from "lucide-react";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";

/** Avance de la tanda en curso. */
export function CargaMasivaProgressBar() {
  const { hechos, total } = useCargaMasivaStore((s) => s.progreso);
  const percent = total > 0 ? Math.round((hechos / total) * 100) : 0;

  return (
    <div className="space-y-1.5 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <Loader2 className="size-3.5 animate-spin text-primary" />
          Registrando documentos. Puedes seguir en otra pantalla.
        </span>
        <span className="text-muted-foreground">
          {hechos} de {total} ({percent}%)
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Avance del registro"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full bg-emerald-500 transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
