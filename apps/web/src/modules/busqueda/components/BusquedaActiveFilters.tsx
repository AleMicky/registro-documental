import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ActiveFilterChip } from "../constants/busqueda.constants";

interface BusquedaActiveFiltersProps {
  chips: ActiveFilterChip[];
  onRemoveChip: (chip: ActiveFilterChip) => void;
  onClearAll: () => void;
}

export function BusquedaActiveFilters({
  chips,
  onRemoveChip,
  onClearAll,
}: BusquedaActiveFiltersProps) {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 bg-muted/10 px-3 py-1.5">
      <span className="text-[11px] font-medium text-muted-foreground">
        Filtros activos:
      </span>
      {chips.map((chip) => (
        <Badge
          key={chip.id}
          variant="secondary"
          className="h-5 max-w-[220px] gap-1 pr-1 pl-2 text-[11px] font-normal"
        >
          <span className="shrink-0 text-muted-foreground">{chip.label}:</span>
          <span className="truncate font-medium text-foreground">
            {chip.value}
          </span>
          <button
            type="button"
            onClick={() => onRemoveChip(chip)}
            aria-label={`Quitar filtro ${chip.label}`}
            className="ml-0.5 shrink-0 rounded-full p-0.5 text-muted-foreground hover:bg-background/80 hover:text-foreground"
          >
            <X className="size-2.5" />
          </button>
        </Badge>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="ml-1 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        Limpiar todo
      </button>
    </div>
  );
}
