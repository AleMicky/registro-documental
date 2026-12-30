import { Button } from "@/components/ui/button";

interface BusquedaEntendidaProps {
  texto: string;
  onBuscarTalCual: () => void;
}

/** Avisa que lo escrito se convirtió en filtros y permite deshacerlo. */
export function BusquedaEntendida({
  texto,
  onBuscarTalCual,
}: BusquedaEntendidaProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-border/60 bg-muted/10 px-3 py-1.5 text-xs text-muted-foreground">
      <span className="min-w-0 break-words">
        «<span className="font-medium text-foreground">{texto}</span>» se
        convirtió en los filtros de arriba.
      </span>
      <Button
        type="button"
        variant="link"
        size="sm"
        className="h-auto p-0 text-xs"
        onClick={onBuscarTalCual}
      >
        Buscar el texto tal cual
      </Button>
    </div>
  );
}
