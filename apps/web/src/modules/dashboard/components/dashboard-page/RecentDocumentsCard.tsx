import { ArrowRight, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { EstadoDocumentoBadge } from "@/modules/documentos/components/EstadoDocumentoBadge";
import type { DashboardResumenResponse } from "../../services/dashboard.service";
import { busquedaHref } from "../../utils/busqueda-href";

export function RecentDocumentsCard({
  documentos,
}: {
  documentos: DashboardResumenResponse["recentDocumentos"];
}) {
  return (
    <Card className="min-w-0 border-border/80">
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold">Documentos recientes</h2>
            <p className="text-xs text-muted-foreground">
              Últimos registros accesibles para tu cuenta
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild className="h-8 text-xs">
            <Link to="/documentos">
              Ver todos
              <ArrowRight className="ml-1 size-3.5" />
            </Link>
          </Button>
        </div>
        {documentos.length === 0 ? (
          <div className="space-y-3 rounded-lg border border-dashed border-border/80 py-8 text-center">
            <p className="text-xs text-muted-foreground">
              Aún no hay documentos registrados.
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link to="/documentos">Ir a Documentos</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-2">
            {documentos.map((doc) => (
              <li key={doc.id}>
                <Link
                  to={busquedaHref({ q: doc.codigo ?? doc.titulo })}
                  className="group flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border/75 p-3 transition-colors hover:border-primary/35 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                    <div className="min-w-0 space-y-0.5">
                      <p
                        className="truncate text-sm font-medium"
                        title={doc.titulo}
                      >
                        {doc.titulo}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {doc.codigo ? `${doc.codigo} · ` : ""}
                        {doc.tipoDocumental ?? "Sin tipo"} · {doc.creadoPor}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {formatDateTime(doc.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge variant="outline" className="font-mono text-[11px]">
                      v{doc.versionLabel}
                    </Badge>
                    <EstadoDocumentoBadge estado={doc.estado} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
