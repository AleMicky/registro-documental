import { RotateCcw } from "lucide-react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";

/** Sustituye la pantalla genérica del router si una página o su carga falla. */
export function RouteError() {
  const error = useRouteError();
  const detalle = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : "";

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 p-6 text-center">
      <h1 className="text-base font-semibold text-foreground">
        No se pudo mostrar esta pantalla
      </h1>
      <p className="text-sm text-muted-foreground">
        Puede deberse a una actualización reciente del sistema o a un corte de
        conexión. Recargue la página.
      </p>
      {detalle && <ErrorAlert message={detalle} />}
      <Button
        type="button"
        size="sm"
        className="gap-1.5"
        onClick={() => window.location.reload()}
      >
        <RotateCcw className="size-3.5" />
        Recargar
      </Button>
    </div>
  );
}
