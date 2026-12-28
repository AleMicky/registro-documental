import { ArrowLeft, type LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface DocumentoRevisionProps {
  datos: [string, string | null | undefined][];
  confirmLabel: string;
  confirmIcon: LucideIcon;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCorrect: () => void;
}

/** Resumen previo: hasta confirmar aquí no se sube ni se registra nada. */
export function DocumentoRevision({
  datos,
  confirmLabel,
  confirmIcon: ConfirmIcon,
  isSubmitting,
  onConfirm,
  onCorrect,
}: DocumentoRevisionProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <div className="border-b border-border/70 bg-muted/25 px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight">
          Revisa antes de guardar
        </h2>
        <p className="text-xs text-muted-foreground">
          Todavía no se guardó nada. El código se genera al confirmar.
        </p>
      </div>

      <CardContent className="space-y-3 p-4">
        <dl className="grid gap-3 sm:grid-cols-2">
          {datos
            .filter(([, valor]) => valor)
            .map(([nombre, valor]) => (
              <div key={nombre} className="min-w-0">
                <dt className="text-[11px] text-muted-foreground">{nombre}</dt>
                <dd className="text-xs font-medium break-words">{valor}</dd>
              </div>
            ))}
        </dl>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border/70 pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            disabled={isSubmitting}
            onClick={onCorrect}
          >
            <ArrowLeft className="size-3.5" />
            Corregir ficha
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8"
            disabled={isSubmitting}
            onClick={onConfirm}
          >
            <ConfirmIcon className="size-3.5" />
            {isSubmitting ? "Guardando..." : confirmLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
