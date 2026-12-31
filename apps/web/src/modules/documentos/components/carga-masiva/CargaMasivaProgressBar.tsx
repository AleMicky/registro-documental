import { AlertTriangle, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import type { BulkFilterMode } from "../../types";
import { BULK_SOFT_WARNING_THRESHOLD } from "../../utils/carga-masiva.utils";

export interface BulkCounts {
  pending: number;
  validationErrorRows: number;
  success: number;
  failed: number;
}

interface CargaMasivaProgressBarProps {
  totalCount: number;
  counts: BulkCounts;
  filterMode: BulkFilterMode;
  onFilterModeChange: (mode: BulkFilterMode) => void;
  /** Lo que falta y las acciones sobre las filas. */
  children?: ReactNode;
}

/** Barra única sobre la grilla: filtros, avance, pendientes y acciones. */
export function CargaMasivaProgressBar({
  totalCount,
  counts,
  filterMode,
  onFilterModeChange,
  children,
}: CargaMasivaProgressBarProps) {
  const isUploading = useCargaMasivaStore((s) => s.isUploading);
  const { hechos, total } = useCargaMasivaStore((s) => s.progreso);
  const percent = total > 0 ? Math.round((hechos / total) * 100) : 0;
  const filtros: { key: BulkFilterMode; label: string }[] = [
    { key: "all", label: `Todas (${totalCount})` },
    { key: "pending", label: `Pendientes (${counts.pending})` },
    {
      key: "errors",
      label: `Por corregir (${counts.validationErrorRows + counts.failed})`,
    },
    { key: "success", label: `Registradas (${counts.success})` },
  ];

  return (
    <div className="space-y-2.5 rounded-lg border border-border/80 bg-card px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex max-w-full flex-wrap rounded-md border border-border/80 bg-muted/40 p-0.5 text-[11px]">
          {filtros.map((opt) => (
            <button
              key={opt.key}
              type="button"
              aria-pressed={filterMode === opt.key}
              onClick={() => onFilterModeChange(opt.key)}
              className={cn(
                "rounded px-2 py-0.5 font-medium transition-colors tabular-nums",
                filterMode === opt.key
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {totalCount > BULK_SOFT_WARNING_THRESHOLD && (
          <Badge
            variant="outline"
            className="h-5 gap-1 border-amber-500/40 bg-amber-500/10 px-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
            title="Los archivos se registran de a uno: un lote grande puede tardar."
          >
            <AlertTriangle className="size-2.5" />
            Lote grande ({totalCount} archivos)
          </Badge>
        )}
      </div>

      {isUploading && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="size-3 animate-spin text-primary" />
              Registrando documentos. Puedes seguir en otra pantalla.
            </span>
            <span>
              {hechos} / {total} ({percent}%)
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
      )}

      {children}
    </div>
  );
}
