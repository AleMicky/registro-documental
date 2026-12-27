import { Badge } from "@/components/ui/badge";
import { useEstadosDocumento } from "../hooks/useEstadosDocumento";

export function EstadoDocumentoBadge({ estado }: { estado: string }) {
  const { etiqueta, variante } = useEstadosDocumento();
  return <Badge variant={variante(estado)}>{etiqueta(estado)}</Badge>;
}
