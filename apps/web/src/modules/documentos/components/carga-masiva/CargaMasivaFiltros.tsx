import { cn } from "@/lib/utils";
import type { BulkFilterMode } from "../../types";

export interface BulkCounts {
  pending: number;
  validationErrorRows: number;
  success: number;
  failed: number;
}

interface Props {
  totalCount: number;
  counts: BulkCounts;
  value: BulkFilterMode;
  onChange: (mode: BulkFilterMode) => void;
}

/** Filtros de la grilla; solo los que separan algo. */
export function CargaMasivaFiltros({
  totalCount,
  counts,
  value,
  onChange,
}: Props) {
  const filtros: { key: BulkFilterMode; label: string; total: number }[] = [
    { key: "all", label: "Todas", total: totalCount },
    { key: "pending", label: "Pendientes", total: counts.pending },
    {
      key: "errors",
      label: "Por corregir",
      total: counts.validationErrorRows + counts.failed,
    },
    { key: "success", label: "Registradas", total: counts.success },
  ];
  const visibles = filtros.filter(
    (f) =>
      f.key === "all" ||
      f.key === value ||
      (f.total > 0 && f.total < totalCount),
  );
  if (visibles.length === 1) return null;

  return (
    <div className="flex max-w-full flex-wrap items-center gap-1">
      {visibles.map((f) => (
        <button
          key={f.key}
          type="button"
          aria-pressed={value === f.key}
          onClick={() => onChange(f.key)}
          className={cn(
            "h-8 rounded-md px-2.5 text-xs font-medium transition-colors tabular-nums focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
            value === f.key
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {f.label} {f.total}
        </button>
      ))}
    </div>
  );
}
