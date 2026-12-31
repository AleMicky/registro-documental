import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";

/** Revierte el último cambio hecho sobre varias filas. */
export function CargaMasivaDeshacer({ className }: { className?: string }) {
  const texto = useCargaMasivaStore((s) => s.ultimoCambio?.texto);
  const deshacer = useCargaMasivaStore((s) => s.deshacer);
  if (!texto) return null;

  return (
    <div className={cn(
        "flex flex-wrap items-center gap-2 text-xs text-muted-foreground",
        className,
      )}>
      <span className="min-w-0 break-words">Último cambio: {texto}</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 gap-1.5 px-2.5 text-xs"
        onClick={deshacer}
      >
        <Undo2 className="size-3.5" />
        Deshacer
      </Button>
    </div>
  );
}
