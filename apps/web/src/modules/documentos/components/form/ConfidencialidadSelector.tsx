import { cn } from "@/lib/utils";
import { useNivelesDocumento } from "../../hooks/useNivelesDocumento";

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
  const { opciones } = useNivelesDocumento();

  return (
    <div
      role="group"
      aria-label="Nivel de confidencialidad"
      className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
    >
      {opciones.map((nivel) => {
        const isSelected = value === nivel.value;
        return (
          <button
            key={nivel.value}
            type="button"
            aria-pressed={isSelected}
            disabled={disabled}
            onClick={() => onChange(nivel.value)}
            className={cn(
              "flex h-8 min-w-0 items-center justify-center rounded-md border px-2 text-xs font-medium transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              isSelected
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border/80 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              disabled && "cursor-not-allowed opacity-60",
            )}
          >
            <span className="truncate">{nivel.label}</span>
          </button>
        );
      })}
    </div>
  );
}
