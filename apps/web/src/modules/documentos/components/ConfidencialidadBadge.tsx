import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useNivelesDocumento } from "../hooks/useNivelesDocumento";

export function ConfidencialidadBadge({
  nivel,
  className,
}: {
  nivel: string;
  className?: string;
}) {
  const { etiqueta, variante } = useNivelesDocumento();
  return (
    <Badge variant={variante(nivel)} className={cn(className)}>
      {etiqueta(nivel)}
    </Badge>
  );
}
