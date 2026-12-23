import type { DashboardResumenResponse } from "@/modules/dashboard/services/dashboard.service";
import type { DashboardCountItem } from "@/modules/dashboard/services/dashboard.service";
import { ArrowRight, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
  type DocumentoConfidencialidad,
} from "@/modules/documentos";
import { BAR_COLORS } from "@/modules/dashboard/components/dashboard-page/BAR_COLORS";

interface DashboardCardHeaderProps {
  resumen: DashboardResumenResponse;
  confidencialidadItems: DashboardCountItem[];
  totalConfidencialidad: number;
  tipoItems: DashboardCountItem[];
  totalTipos: number;
  canManageSecurity: boolean;
}

export function DashboardCardHeader({
  resumen,
  confidencialidadItems,
  totalConfidencialidad,
  tipoItems,
  totalTipos,
  canManageSecurity,
}: DashboardCardHeaderProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="border-border/80">
        <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
          <div className="space-y-1">
            <CardTitle className="text-base">Documentos recientes</CardTitle>
            <CardDescription>
              Últimos registros accesibles para tu cuenta
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="-mr-2 h-8 text-xs text-muted-foreground hover:text-foreground"
          >
            <Link to="/documentos">
              Ver todos
              <ArrowRight className="ml-1 size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {resumen.recentDocumentos.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border/80 py-8 text-center text-xs text-muted-foreground">
              Aún no hay documentos registrados.
            </p>
          ) : (
            resumen.recentDocumentos.map((doc) => (
              <Link
                key={doc.id}
                to="/documentos"
                className="group flex items-start justify-between gap-3 rounded-lg border border-border/75 bg-background/60 p-3 transition-colors hover:border-primary/35 hover:bg-accent/40"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                    <FileText className="size-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {doc.titulo}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {doc.codigo ? `${doc.codigo} · ` : ""}
                      {doc.tipoDocumental ?? "Sin tipo"} · por {doc.creadoPor}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge variant="outline" className="font-mono text-[10px]">
                    v{doc.versionLabel}
                  </Badge>
                  <StatusBadge
                    value={doc.estado}
                    labels={DOCUMENTO_ESTADO_LABELS}
                    variants={DOCUMENTO_ESTADO_VARIANTS}
                  />
                </div>
              </Link>
            ))
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Distribución por clasificación y tipos
            </CardTitle>
            <CardDescription>
              Proporción de documentos según confidencialidad y tipo documental
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Por confidencialidad
              </p>
              {confidencialidadItems.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Sin datos disponibles.
                </p>
              ) : (
                <div className="space-y-2">
                  {confidencialidadItems.map((item, idx) => {
                    const pct =
                      totalConfidencialidad > 0
                        ? Math.round((item.count / totalConfidencialidad) * 100)
                        : 0;
                    const label =
                      item.key in DOCUMENTO_CONFIDENCIALIDAD_LABELS
                        ? DOCUMENTO_CONFIDENCIALIDAD_LABELS[
                            item.key as DocumentoConfidencialidad
                          ]
                        : "Sin clasificar";

                    return (
                      <div key={item.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">
                            {label}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {item.count}{" "}
                            <span className="text-[11px]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                            style={{ width: `${Math.max(pct, 2)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2.5 border-t border-border/70 pt-4">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Principales tipos documentales
              </p>
              {tipoItems.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Sin tipos asignados aún.
                </p>
              ) : (
                <div className="space-y-2">
                  {tipoItems.map((item) => {
                    const pct =
                      totalTipos > 0
                        ? Math.round((item.count / totalTipos) * 100)
                        : 0;

                    return (
                      <div key={item.key} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-foreground">
                            {item.key}
                          </span>
                          <span className="shrink-0 text-muted-foreground tabular-nums">
                            {item.count}{" "}
                            <span className="text-[11px]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary/80 transition-all duration-300"
                            style={{ width: `${Math.max(pct, 2)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {canManageSecurity && resumen.recentAuditoria.length > 0 && (
          <Card className="border-border/80">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <CardTitle className="text-base">
                Actividad reciente de auditoría
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="-mr-2 h-8 text-xs text-muted-foreground hover:text-foreground"
              >
                <Link to="/auditoria">
                  Ver bitácora
                  <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {resumen.recentAuditoria.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-background/60 px-2.5 py-2 text-xs"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-medium text-foreground">
                      {log.usuario}
                    </span>{" "}
                    <Badge
                      variant="outline"
                      className="mx-1 font-mono text-[10px]"
                    >
                      {log.accion}
                    </Badge>
                    <span className="text-muted-foreground">
                      {log.recursoNombre ?? ""}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
