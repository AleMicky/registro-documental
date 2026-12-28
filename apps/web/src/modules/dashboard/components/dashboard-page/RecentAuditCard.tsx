import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import type { DashboardResumenResponse } from "../../services/dashboard.service";

export function RecentAuditCard({
  logs,
}: {
  logs: DashboardResumenResponse["recentAuditoria"];
}) {
  return (
    <Card className="border-border/80">
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 text-base font-semibold">
            Actividad de auditoría
          </h2>
          <Button variant="ghost" size="sm" asChild className="h-8 text-xs">
            <Link to="/auditoria">
              Ver bitácora
              <ArrowRight className="ml-1 size-3.5" />
            </Link>
          </Button>
        </div>
        {logs.slice(0, 5).map((log) => (
          <div
            key={log.id}
            className="space-y-1 rounded-md border border-border/60 px-2.5 py-2 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{log.usuario}</span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {formatDateTime(log.createdAt)}
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <Badge variant="outline" className="font-mono text-[11px]">
                {log.accion}
              </Badge>
              <span className="truncate text-muted-foreground">
                {log.recursoNombre ?? ""}
              </span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
