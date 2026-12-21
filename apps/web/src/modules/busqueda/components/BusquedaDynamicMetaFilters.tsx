import { SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CatMetadatoCampo } from "@/modules/catalogos";
import { ALL_VALUE } from "../constants/busqueda.constants";

interface BusquedaDynamicMetaFiltersProps {
  campos: CatMetadatoCampo[];
  values: Record<string, string>;
  onChange: (clave: string, value: string) => void;
  onClearAll: () => void;
}

export function BusquedaDynamicMetaFilters({
  campos,
  values,
  onChange,
  onClearAll,
}: BusquedaDynamicMetaFiltersProps) {
  if (campos.length === 0) return null;

  const activeCount = campos.filter((c) => {
    const v = values[c.clave];
    return Boolean(v && v.trim() && v !== ALL_VALUE);
  }).length;

  return (
    <div className="space-y-2 rounded-md border border-border/70 bg-background/80 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <SlidersHorizontal className="size-3" />
          <span>Metadatos dinámicos</span>
          {activeCount > 0 && (
            <span className="rounded bg-primary/15 px-1.5 font-mono text-[10px] text-primary">
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground"
          >
            <X className="size-3" />
            Limpiar metadatos
          </button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {campos.map((campo) => {
          const currentVal = values[campo.clave] ?? "";

          if (campo.tipoDato === "SELECCION") {
            return (
              <div key={campo.id} className="space-y-0.5">
                <span className="block truncate text-[10px] font-medium text-muted-foreground">
                  {campo.etiqueta}
                </span>
                <Select
                  value={currentVal || ALL_VALUE}
                  onValueChange={(v) =>
                    onChange(campo.clave, v === ALL_VALUE ? "" : v)
                  }
                >
                  <SelectTrigger
                    size="sm"
                    aria-label={campo.etiqueta}
                    className="h-7 w-full bg-background text-xs"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE} className="text-xs">
                      Todos
                    </SelectItem>
                    {campo.opciones.map((opt) => (
                      <SelectItem key={opt} value={opt} className="text-xs">
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          }

          if (campo.tipoDato === "BOOLEANO") {
            return (
              <div key={campo.id} className="space-y-0.5">
                <span className="block truncate text-[10px] font-medium text-muted-foreground">
                  {campo.etiqueta}
                </span>
                <Select
                  value={currentVal || ALL_VALUE}
                  onValueChange={(v) =>
                    onChange(campo.clave, v === ALL_VALUE ? "" : v)
                  }
                >
                  <SelectTrigger
                    size="sm"
                    aria-label={campo.etiqueta}
                    className="h-7 w-full bg-background text-xs"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE} className="text-xs">
                      Todos
                    </SelectItem>
                    <SelectItem value="true" className="text-xs">
                      Sí
                    </SelectItem>
                    <SelectItem value="false" className="text-xs">
                      No
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            );
          }

          const inputType =
            campo.tipoDato === "FECHA"
              ? "date"
              : campo.tipoDato === "NUMERO" || campo.tipoDato === "MONEDA"
                ? "number"
                : "text";

          return (
            <div key={campo.id} className="space-y-0.5">
              <span className="block truncate text-[10px] font-medium text-muted-foreground">
                {campo.etiqueta}
              </span>
              <Input
                type={inputType}
                aria-label={campo.etiqueta}
                placeholder={campo.descripcion ?? `Filtrar por ${campo.etiqueta}`}
                value={currentVal}
                className="h-7 bg-background text-xs md:text-xs dark:[color-scheme:dark]"
                onChange={(e) => onChange(campo.clave, e.target.value)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
