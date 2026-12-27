import { cn } from "@/lib/utils";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
} from "../../constants";
import { CONFIDENCIALIDAD_STYLES } from "./documento-form.constants";

interface ConfidencialidadSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

export function ConfidencialidadSelector({
  value,
  onChange,
  disabled,
}: ConfidencialidadSelectorProps) {
  return (
    <div
      role="group"
      aria-label="Nivel de confidencialidad"
      className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
    >
      {DOCUMENTO_CONFIDENCIALIDADES.map((nivel) => {
        const isSelected = value === nivel;
        const style = CONFIDENCIALIDAD_STYLES[nivel];
        return (
          <button
            key={nivel}
            type="button"
            aria-pressed={isSelected}
            disabled={disabled}
            onClick={() => onChange(nivel)}
            className={cn(
              "flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              isSelected
                ? style.active
                : "border-border/80 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              disabled && "cursor-not-allowed opacity-60",
            )}
          >
            <span className={cn("size-1.5 shrink-0 rounded-full", style.dot)} />
            <span className="truncate">
              {DOCUMENTO_CONFIDENCIALIDAD_LABELS[nivel]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
