import { FileSpreadsheet, TableProperties } from "lucide-react";
import type { ModoRevision } from "@/store/carga-masiva.store";

const OPCIONES = [
  {
    modo: "excel",
    icono: FileSpreadsheet,
    titulo: "Completar en Excel",
    detalle:
      "Descarga la plantilla, llénala cuando puedas y súbela para autocompletar.",
  },
  {
    modo: "pantalla",
    icono: TableProperties,
    titulo: "Completar en pantalla",
    detalle: "Edita los datos ahora en la grilla.",
  },
] as const;

export function CargaMasivaModoRevision({
  onElegir,
}: {
  onElegir: (modo: ModoRevision) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {OPCIONES.map(({ modo, icono: Icono, titulo, detalle }) => (
        <button
          key={modo}
          type="button"
          onClick={() => onElegir(modo)}
          className="min-w-0 rounded-lg border border-border/80 bg-card p-4 text-left transition-colors hover:border-primary hover:bg-muted/40"
        >
          <Icono className="mb-2 size-5 text-primary" />
          <span className="block text-sm font-medium">{titulo}</span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {detalle}
          </span>
        </button>
      ))}
    </div>
  );
}
