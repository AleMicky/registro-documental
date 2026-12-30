import { formatDateTime, formatRelativeTime } from "@/lib/format";

interface ModificadoPorProps {
  fecha?: string | null;
  usuario?: string | null;
}

/** "Modificado hace 13 horas por Ana"; la fecha exacta va en el tooltip. */
export function ModificadoPor({ fecha, usuario }: ModificadoPorProps) {
  if (!fecha) return null;
  return (
    <span
      title={formatDateTime(fecha)}
      className="block text-xs break-words whitespace-normal text-muted-foreground"
    >
      Modificado {formatRelativeTime(fecha)}
      {usuario ? ` por ${usuario}` : ""}
    </span>
  );
}
