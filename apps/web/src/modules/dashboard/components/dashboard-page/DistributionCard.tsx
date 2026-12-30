import { Card, CardContent } from "@/components/ui/card";
import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { useNivelesDocumento } from "@/modules/documentos/hooks/useNivelesDocumento";
import type { DashboardResumenResponse } from "../../services/dashboard.service";
import { busquedaHref } from "../../utils/busqueda-href";
import { BAR_COLORS } from "./BAR_COLORS";
import { DistributionBar } from "./DistributionBar";

export function DistributionCard({
  resumen,
}: {
  resumen: DashboardResumenResponse;
}) {
  const { etiqueta } = useNivelesDocumento();
  const tipos = useTiposDocumentalesQuery(false).data ?? [];
  const nombreTipo = new Map(tipos.map((t) => [t.codigo, t.nombre]));
  const total = resumen.totals.documentos;
  const niveles = [...resumen.documentosPorConfidencialidad].sort(
    (a, b) => b.count - a.count,
  );
  const titulo =
    "text-xs font-semibold tracking-wide text-muted-foreground uppercase";

  return (
    <Card className="border-border/80">
      <CardContent className="space-y-5">
        <section className="space-y-2.5">
          <h2 className={titulo}>Por confidencialidad</h2>
          {niveles.length === 0 && (
            <p className="text-xs text-muted-foreground">Sin datos.</p>
          )}
          {niveles.map((item, idx) => {
            const sinClasificar = item.key === "SIN_CLASIFICAR";
            return (
              <DistributionBar
                key={item.key}
                label={sinClasificar ? "Sin clasificar" : etiqueta(item.key)}
                count={item.count}
                total={total}
                barClassName={BAR_COLORS[idx % BAR_COLORS.length]}
                to={
                  sinClasificar
                    ? undefined
                    : busquedaHref({
                        metadatos: { confidencialidad: item.key },
                      })
                }
              />
            );
          })}
        </section>
        <section className="space-y-2.5 border-t border-border/70 pt-4">
          <h2 className={titulo}>Principales tipos documentales</h2>
          {resumen.documentosPorTipo.length === 0 && (
            <p className="text-xs text-muted-foreground">Sin datos.</p>
          )}
          {resumen.documentosPorTipo.map((item) => (
            <DistributionBar
              key={item.key}
              label={nombreTipo.get(item.key) ?? item.key}
              count={item.count}
              total={total}
              barClassName="bg-primary/80"
              to={
                item.key === "Sin tipo"
                  ? undefined
                  : busquedaHref({ metadatos: { tipoDocumental: item.key } })
              }
            />
          ))}
        </section>
      </CardContent>
    </Card>
  );
}
