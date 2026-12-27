import { CheckCircle2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CatEsquemaCodificacionItem } from "@/modules/catalogos";

interface SitioFormatosBarProps {
  esquemas: CatEsquemaCodificacionItem[];
  seleccionado?: string;
  activo?: string | null;
  asignando: boolean;
  onSelect: (id: string) => void;
  onUsar: (esquema: CatEsquemaCodificacionItem) => void;
  onEliminar: (esquema: CatEsquemaCodificacionItem) => void;
  onNuevo: () => void;
  onEditar: (esquema: CatEsquemaCodificacionItem) => void;
}

export function SitioFormatosBar({
  esquemas,
  seleccionado,
  activo,
  asignando,
  onSelect,
  onUsar,
  onEliminar,
  onNuevo,
  onEditar,
}: SitioFormatosBarProps) {
  const actual = esquemas.find((e) => e.id === seleccionado);
  const enUso = actual?.id === activo;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      <span className="text-xs font-semibold text-foreground">Formatos:</span>
      {esquemas.length === 0 && (
        <span className="text-xs text-muted-foreground">ninguno propio</span>
      )}
      {esquemas.map((esq) => (
        <Button
          key={esq.id}
          type="button"
          size="sm"
          variant="outline"
          className={cn(
            "h-8 max-w-60 min-w-0 gap-1.5 text-xs",
            esq.id === seleccionado && "border-primary/50 bg-primary/[0.08]",
          )}
          title={esq.codigo}
          aria-pressed={esq.id === seleccionado}
          onClick={() => onSelect(esq.id)}
        >
          {esq.id === activo && (
            <CheckCircle2
              className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-label="Activo en el sitio"
            />
          )}
          <span className="truncate">{esq.nombre}</span>
        </Button>
      ))}
      <div className="ml-auto flex items-center gap-1.5">
        {actual && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1 text-xs"
            onClick={() => onEditar(actual)}
          >
            <Pencil className="size-3.5" />
            Editar
          </Button>
        )}
        {actual && !enUso && (
          <Button
            type="button"
            size="sm"
            className="h-8 text-xs"
            disabled={asignando}
            onClick={() => onUsar(actual)}
          >
            Usar en este sitio
          </Button>
        )}
        {actual && !enUso && !actual.esPredeterminado && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Eliminar ${actual.nombre}`}
            onClick={() => onEliminar(actual)}
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1 text-xs"
          onClick={onNuevo}
        >
          <Plus className="size-3.5" />
          Nuevo
        </Button>
      </div>
    </div>
  );
}
