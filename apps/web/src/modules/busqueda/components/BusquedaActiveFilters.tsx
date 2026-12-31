import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ActiveFilterChip } from "../constants/busqueda-chips";

interface BusquedaActiveFiltersProps {
  chips: ActiveFilterChip[];
  onRemoveChip: (chip: ActiveFilterChip) => void;
  /** Lo escrito que se convirtió en estos filtros. */
  textoEntendido?: string;
  onBuscarTalCual: () => void;
}

export function BusquedaActiveFilters({
  chips,
  onRemoveChip,
  textoEntendido,
  onBuscarTalCual,
}: BusquedaActiveFiltersProps) {
  if (chips.length === 0 && !textoEntendido) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 bg-muted/10 px-3 py-1.5">
      <span className="text-[11px] font-medium text-muted-foreground">
        Filtros:
      </span>
      {chips.map((chip) => (
        <Badge
          key={chip.key}
          variant="secondary"
          className="h-5 max-w-[260px] gap-1 pr-1 pl-2 text-[11px] font-normal"
          title={`${chip.label}: ${chip.value}`}
        >
          <span className="shrink-0 text-muted-foreground">{chip.label}:</span>
          <span className="truncate font-medium text-foreground">
            {chip.value}
          </span>
          <button
            type="button"
            onClick={() => onRemoveChip(chip)}
            aria-label={`Quitar filtro ${chip.label}: ${chip.value}`}
            className="ml-0.5 shrink-0 rounded-full p-0.5 text-muted-foreground hover:bg-background/80 hover:text-foreground"
          >
            <X className="size-2.5" />
          </button>
        </Badge>
      ))}
      {textoEntendido && (
        <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground sm:ml-auto">
          <span className="min-w-0 break-words">
            Interpretado de «{textoEntendido}»
          </span>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0 text-[11px]"
            onClick={onBuscarTalCual}
          >
            Buscar tal cual
          </Button>
        </span>
      )}
    </div>
  );
}
