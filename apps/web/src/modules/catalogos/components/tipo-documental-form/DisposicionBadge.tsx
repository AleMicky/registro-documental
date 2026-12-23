import { Archive, ShieldCheck, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { DisposicionFinal } from "@/modules/catalogos/types/tipos-documentales.types";

export const CURRENT_YEAR = new Date().getFullYear();

export function DisposicionBadge({
  disposicion,
}: {
  disposicion: DisposicionFinal | null;
}) {
  if (!disposicion) {
    return <span className="text-muted-foreground/50">—</span>;
  }

  if (disposicion === "CONSERVAR") {
    return (
      <Badge
        variant="outline"
        className="h-5 gap-1 border-emerald-500/30 bg-emerald-500/10 px-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
      >
        <ShieldCheck className="size-3 shrink-0" />
        Conservar
      </Badge>
    );
  }

  if (disposicion === "ARCHIVAR") {
    return (
      <Badge
        variant="outline"
        className="h-5 gap-1 border-sky-500/30 bg-sky-500/10 px-1.5 text-[10px] font-medium text-sky-700 dark:text-sky-400"
      >
        <Archive className="size-3 shrink-0" />
        Archivar
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="h-5 gap-1 border-destructive/30 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive"
    >
      <Trash2 className="size-3 shrink-0" />
      Eliminar
    </Badge>
  );
}
