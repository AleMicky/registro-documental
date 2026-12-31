import { Badge } from "@/components/ui/badge";

/** Archivo que está en Alfresco pero aún no se ha catalogado. */
export function SinFichaBadge() {
  return (
    <Badge
      variant="outline"
      className="h-5 border-amber-500/40 bg-amber-500/10 px-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
    >
      Sin ficha
    </Badge>
  );
}
