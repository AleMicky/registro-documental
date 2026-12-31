import { cn } from "@/lib/utils";
import type { FichaFilterMode } from "@/modules/documentos/components/folder-documentos-table/FolderDocumentosTable.types";

interface FichaFilterToggleProps {
  value: FichaFilterMode;
  conFicha: number;
  sinFicha: number;
  onChange: (value: FichaFilterMode) => void;
}

export function FichaFilterToggle({
  value,
  conFicha,
  sinFicha,
  onChange,
}: FichaFilterToggleProps) {
  const options = [
    { key: "all", label: "Todos", count: conFicha + sinFicha },
    { key: "cataloged", label: "Con ficha", count: conFicha },
    { key: "uncataloged", label: "Sin ficha", count: sinFicha },
  ] as const;

  return (
    <div
      role="group"
      aria-label="Filtrar archivos por ficha"
      className="inline-flex rounded-lg border border-border/80 bg-muted/40 p-0.5"
    >
      {options.map(({ key, label, count }) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "h-6 rounded-md px-2 text-xs font-medium tabular-nums transition-colors",
            value === key
              ? "bg-background text-foreground shadow-2xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label} <span className="opacity-70">{count}</span>
        </button>
      ))}
    </div>
  );
}
