import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BulkFilterMode } from "../../types";
import { BULK_SOFT_WARNING_THRESHOLD } from "../../utils/carga-masiva.utils";

interface CargaMasivaProgressBarProps {
  totalCount: number;
  pendingCount: number;
  validationErrorRowsCount: number;
  successCount: number;
  failedCount: number;
  isUploading: boolean;
  isStopping: boolean;
  uploadDisabledReason?: string | null;
  filterMode: BulkFilterMode;
  onFilterModeChange: (mode: BulkFilterMode) => void;
  onStartUpload: () => void;
  onStopUpload: () => void;
  onRetryFailed: () => void;
  onClearCompleted: () => void;
  canUndo: boolean;
  onUndo: () => void;
}

export function CargaMasivaProgressBar({
  totalCount,
  pendingCount,
  validationErrorRowsCount,
  successCount,
  failedCount,
  isUploading,
  isStopping,
  uploadDisabledReason,
  filterMode,
  onFilterModeChange,
  onStartUpload,
  onStopUpload,
  onRetryFailed,
  onClearCompleted,
  canUndo,
  onUndo,
}: CargaMasivaProgressBarProps) {
  const completedCount = successCount + failedCount;
  const percent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const readyToUploadCount = Math.max(
    0,
    pendingCount - validationErrorRowsCount,
  );
  const canStart =
    !isUploading &&
    !uploadDisabledReason &&
    pendingCount > 0 &&
    validationErrorRowsCount === 0;

  return (
    <div className="space-y-2 rounded-lg border border-border/80 bg-card px-3.5 py-2.5">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Filtros / contadores de estado */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-md border border-border/80 bg-muted/40 p-0.5 text-[11px]">
            {(
              [
                { key: "all", label: `Todas (${totalCount})` },
                { key: "pending", label: `Pendientes (${pendingCount})` },
                {
                  key: "errors",
                  label: `Errores (${validationErrorRowsCount + failedCount})`,
                },
                { key: "success", label: `Registradas (${successCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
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
              title="Los lotes muy grandes se cargan secuencialmente."
            >
              <AlertTriangle className="size-2.5" />
              Lote grande ({totalCount} archivos)
            </Badge>
          )}

          {uploadDisabledReason && (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-destructive/35 bg-destructive/10 px-1.5 text-[11px] font-medium text-destructive"
            >
              <AlertTriangle className="size-2.5" />
              {uploadDisabledReason}
            </Badge>
          )}
        </div>

        {/* Acciones de ejecución */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="size-8"
            disabled={!canUndo || isUploading}
            title="Deshacer último cambio masivo (Ctrl+Z)"
            aria-label="Deshacer"
            onClick={onUndo}
          >
            <Undo2 className="size-3.5" />
          </Button>

          {successCount > 0 && !isUploading && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={onClearCompleted}
            >
              <Trash2 className="size-3.5" />
              Limpiar registradas ({successCount})
            </Button>
          )}

          {failedCount > 0 && !isUploading && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={Boolean(uploadDisabledReason)}
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={onRetryFailed}
            >
              <RotateCcw className="size-3.5" />
              Reintentar fallidas ({failedCount})
            </Button>
          )}

          {isUploading ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={isStopping}
              className="h-8 gap-1.5 px-3 text-xs"
              onClick={onStopUpload}
            >
              {isStopping ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Square className="size-3" />
              )}
              {isStopping ? "Deteniendo..." : "Detener carga"}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={!canStart}
              className="h-8 gap-1.5 px-3.5 text-xs"
              title={
                uploadDisabledReason
                  ? uploadDisabledReason
                  : validationErrorRowsCount > 0
                    ? `Corrige ${validationErrorRowsCount} fila(s) con errores antes de iniciar la carga.`
                    : "Iniciar carga secuencial del lote"
              }
              onClick={onStartUpload}
            >
              <Play className="size-3.5" />
              Iniciar carga ({readyToUploadCount})
            </Button>
          )}
        </div>
      </div>

      {/* Barra de progreso */}
      {(isUploading || completedCount > 0) && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              {isUploading ? (
                <>
                  <Loader2 className="size-3 animate-spin text-primary" />
                  Cargando archivos secuencialmente...
                </>
              ) : failedCount === 0 && successCount === totalCount ? (
                <>
                  <CheckCircle2 className="size-3 text-emerald-600" />
                  Lote completado sin errores
                </>
              ) : (
                <span>Progreso del lote</span>
              )}
            </span>
            <span>
              {completedCount} / {totalCount} ({percent}%)
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full transition-all duration-300",
                failedCount > 0 && !isUploading
                  ? "bg-amber-500"
                  : "bg-emerald-500",
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
