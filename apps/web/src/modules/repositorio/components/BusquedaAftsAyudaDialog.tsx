import { CircleHelp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GUIA_BUSQUEDA_AFTS } from "../constants/busqueda-afts-guia";

export function BusquedaAftsAyudaDialog({
  onUsarEjemplo,
}: {
  onUsarEjemplo: (consulta: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const usarEjemplo = (consulta: string) => {
    onUsarEjemplo(consulta);
    setOpen(false);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 shrink-0 gap-1.5 text-xs"
        onClick={() => setOpen(true)}
      >
        <CircleHelp className="size-3.5" />
        Ayuda
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto p-4 sm:max-w-4xl sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-lg">Guía de búsqueda</DialogTitle>
          </DialogHeader>

          <div className="rounded-lg bg-muted/60 p-4">
            <p className="mb-2 text-sm font-semibold">Cómo se usa</p>
            <ol className="list-decimal space-y-1 pl-4 text-sm">
              <li>Busca abajo el caso parecido al tuyo y pulsa «Usar».</li>
              <li>En «Consulta AFTS», cambia la palabra por la tuya.</li>
              <li>Pulsa «Ejecutar búsqueda».</li>
            </ol>
            <p className="mt-2 text-xs text-muted-foreground">
              El asterisco (*) significa «cualquier texto». Tipo, Aspecto y
              Sitio pueden quedar vacíos. Se muestran como máximo 25
              resultados.
            </p>
          </div>

          {GUIA_BUSQUEDA_AFTS.map(({ seccion, comandos }) => (
            <section key={seccion} className="min-w-0 space-y-2">
              <h3 className="text-sm font-semibold">{seccion}</h3>
              <div className="divide-y divide-border/70 rounded-lg border border-border/80">
                {comandos.map((item) => (
                  <div
                    key={item.comando}
                    className="grid gap-2 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <code className="block break-all font-mono text-xs font-semibold">
                        {item.comando}
                      </code>
                      <p className="text-xs text-muted-foreground">
                        {item.explicacion}
                      </p>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] text-muted-foreground">
                        Ejemplo
                      </p>
                      <code className="block break-all font-mono text-xs text-primary">
                        {item.ejemplo}
                      </code>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8 w-full text-xs md:w-auto"
                      onClick={() => usarEjemplo(item.ejemplo)}
                    >
                      Usar
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
