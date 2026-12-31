import { FileSearch, RotateCcw, X } from "lucide-react";
import { EmptyState } from "@/components/common";
import { Button } from "@/components/ui/button";
import type { ActiveFilterChip } from "../constants/busqueda-chips";

interface BusquedaSinResultadosProps {
  chips: ActiveFilterChip[];
  variasPalabras: boolean;
  onRemoveChip: (chip: ActiveFilterChip) => void;
  onReset: () => void;
}

/** Sin coincidencias: ofrece quitar justo lo que puede estar sobrando. */
export function BusquedaSinResultados({
  chips,
  variasPalabras,
  onRemoveChip,
  onReset,
}: BusquedaSinResultadosProps) {
  const consejo = chips.length
    ? "Quita alguno de los filtros para ampliar la búsqueda."
    : variasPalabras
      ? "Deben aparecer todas las palabras: prueba con menos."
      : "Revisa la ortografía o prueba con otra palabra.";

  return (
    <EmptyState
      icon={<FileSearch className="size-9" />}
      title="Sin coincidencias"
      description={consejo}
      action={
        <div className="flex max-w-xl flex-wrap items-center justify-center gap-1.5">
          {chips.map((chip) => (
            <Button
              key={chip.key}
              type="button"
              size="sm"
              variant="outline"
              className="h-8 max-w-[260px] gap-1.5 text-xs"
              title={`Quitar ${chip.label}: ${chip.value}`}
              onClick={() => onRemoveChip(chip)}
            >
              <X className="size-3.5" />
              <span className="truncate">
                {chip.label}: {chip.value}
              </span>
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 text-xs"
            onClick={onReset}
          >
            <RotateCcw className="size-3.5" />
            Limpiar todo
          </Button>
        </div>
      }
    />
  );
}
