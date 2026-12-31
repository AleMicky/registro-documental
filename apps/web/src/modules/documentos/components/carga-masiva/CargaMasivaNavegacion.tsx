import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface Props {
  onBack?: () => void;
  backLabel?: string;
  /** Situación del lote o motivo por el que aún no se puede seguir. */
  mensaje?: string | null;
  /** Acción principal del paso. */
  children?: ReactNode;
}

/** Barra fija al pie: volver, situación y la acción principal del paso. */
export function CargaMasivaNavegacion({
  onBack,
  backLabel = "Anterior",
  mensaje,
  children,
}: Props) {
  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card/95 px-4 py-2.5 shadow-md backdrop-blur-sm">
      <div>
        {onBack && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 px-3 text-xs"
            onClick={onBack}
          >
            <ArrowLeft className="size-3.5" />
            {backLabel}
          </Button>
        )}
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-end gap-2.5">
        {mensaje && (
          <span
            role="status"
            className="min-w-0 text-xs break-words text-muted-foreground tabular-nums"
          >
            {mensaje}
          </span>
        )}
        {children}
      </div>
    </div>
  );
}
