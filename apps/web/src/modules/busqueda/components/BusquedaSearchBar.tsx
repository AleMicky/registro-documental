import { Loader2, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { useWatch } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type BusquedaSearchBarProps } from "./busqueda-search-bar/BusquedaSearchBarProps";
import { BusquedaFiltros } from "./BusquedaFiltros";

export function BusquedaSearchBar({
  form,
  opciones,
  filtrosActivos,
  isFetching,
  hasSearched,
  onSubmit,
  onReset,
}: BusquedaSearchBarProps) {
  const [abierto, setAbierto] = useState(false);
  const currentQuery = useWatch({ control: form.control, name: "q" }) ?? "";

  const limpiarTexto = () => {
    form.setValue("q", "");
    form.setFocus("q");
    // Los resultados deben corresponder a lo que muestra la caja.
    if (hasSearched) void form.handleSubmit(onSubmit)();
  };

  return (
    <div className="border-b border-border/70 bg-muted/20 px-3 py-2.5">
      <form
        // Si hay un error dentro del panel cerrado, se abre para mostrarlo.
        onSubmit={form.handleSubmit(onSubmit, () => setAbierto(true))}
        className="space-y-2.5"
        noValidate
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              aria-label="Buscar texto en documentos"
              className="h-9 bg-background pr-8 pl-8 text-sm"
              placeholder="Escribe tipo, año, extensión o cualquier texto del documento…"
              title='Encuentra todas las palabras en cualquier orden. Usa "comillas" para una frase exacta.'
              {...form.register("q")}
            />
            {currentQuery && (
              <button
                type="button"
                onClick={limpiarTexto}
                aria-label="Limpiar texto de búsqueda"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9 gap-1.5 px-3 text-xs"
            onClick={() => setAbierto((prev) => !prev)}
            aria-expanded={abierto}
            aria-controls="busqueda-filtros"
          >
            <SlidersHorizontal className="size-3.5" />
            Filtros
            {filtrosActivos > 0 && (
              <Badge className="h-4 min-w-4 px-1 text-[11px] tabular-nums">
                {filtrosActivos}
              </Badge>
            )}
          </Button>

          <Button
            type="submit"
            size="sm"
            className="h-9 gap-1.5 px-4 text-xs"
          >
            {isFetching ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Search className="size-3.5" />
            )}
            Buscar
          </Button>

          {hasSearched && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-9 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={onReset}
              title="Limpiar búsqueda y filtros"
              aria-label="Limpiar búsqueda y filtros"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">Limpiar</span>
            </Button>
          )}
        </div>

        {abierto && (
          <BusquedaFiltros
            form={form}
            opciones={opciones}
            onElegir={() => void form.handleSubmit(onSubmit)()}
          />
        )}
      </form>
    </div>
  );
}
