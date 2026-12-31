import type { ReactNode } from "react";
import { ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";

interface Props {
  /** Motivo por el que aún no se conocen los campos; null si ya están. */
  motivo: string | null;
  error: unknown;
  onReintentar: () => void;
  children: ReactNode;
}

/** Muestra la revisión solo cuando se conocen los campos de la carpeta. */
export function CargaMasivaCampos({
  motivo,
  error,
  onReintentar,
  children,
}: Props) {
  if (!motivo) return children;
  if (!error) {
    return (
      <p role="status" className="p-4 text-xs text-muted-foreground">
        {motivo}
      </p>
    );
  }
  return (
    <div className="space-y-2 p-4">
      <ErrorAlert message={`${motivo}: ${getApiErrorMessage(error)}`} />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 text-xs"
        onClick={onReintentar}
      >
        Reintentar
      </Button>
    </div>
  );
}
