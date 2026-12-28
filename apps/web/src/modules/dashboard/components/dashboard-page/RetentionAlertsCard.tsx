import { CalendarClock } from "lucide-react";
import { Link } from "react-router-dom";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import { useRetencionAlertasQuery } from "@/modules/catalogos";

const MAX_ITEMS = 5;

/** Solo para administradores: el endpoint exige permisos de seguridad. */
export function RetentionAlertsCard() {
  const query = useRetencionAlertasQuery();
  const data = query.data;

  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }
  if (!data || data.items.length === 0) return null;

  return (
    <Card className="border-amber-500/40">
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <CalendarClock className="size-4 text-amber-600 dark:text-amber-400" />
            Alertas de retención
          </h2>
          <div className="flex gap-1.5">
            <Badge variant="destructive">{data.totalVencidos} vencido(s)</Badge>
            <Badge variant="outline">{data.totalProximos} por vencer</Badge>
          </div>
        </div>
        <ul className="divide-y divide-border/60">
          {data.items.slice(0, MAX_ITEMS).map((item) => (
            <li key={item.documentoId}>
              <Link
                to={`/documentos/${item.documentoId}/editar`}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs hover:text-primary"
              >
                <span className="min-w-0 flex-1 truncate" title={item.titulo}>
                  {item.codigo ? `${item.codigo} · ` : ""}
                  {item.titulo}
                </span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {item.estadoAlerta === "VENCIDO"
                    ? `Vencido hace ${Math.abs(item.diasRestantes)} día(s)`
                    : `Vence en ${item.diasRestantes} día(s)`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {data.items.length > MAX_ITEMS && (
          <p className="text-xs text-muted-foreground">
            Se muestran los {MAX_ITEMS} más urgentes de {data.items.length}.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
