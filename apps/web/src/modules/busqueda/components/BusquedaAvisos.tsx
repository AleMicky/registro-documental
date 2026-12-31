import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BusquedaAvisosProps {
  isFetching: boolean;
  onReintentar: () => void;
}

/** Alfresco no respondió: los resultados pueden no ser todos. */
export function BusquedaAvisos({
  isFetching,
  onReintentar,
}: BusquedaAvisosProps) {
  return (
    <div
      role="status"
      className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
    >
      <TriangleAlert className="size-3.5 shrink-0" />
      <span className="min-w-0 flex-1 break-words">
        No se pudo buscar por completo dentro de los archivos: pueden faltar
        resultados.
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-7 text-xs"
        disabled={isFetching}
        onClick={onReintentar}
      >
        Reintentar
      </Button>
    </div>
  );
}
