import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { DataTable } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { COMPACT_TABLE_CLASS } from "@/modules/catalogos/components/CatalogosUi";
import { useTiposDocumentalesTabState } from "@/modules/catalogos/hooks/tipos-documentales-tab/useTiposDocumentalesTabState";
import { useTiposDocumentalesTabActions } from "@/modules/catalogos/hooks/tipos-documentales-tab/useTiposDocumentalesTabActions";

interface TiposDocumentalesCardProps {
  alertas: NonNullable<
    ReturnType<typeof useTiposDocumentalesTabState>["alertas"]
  >;
  setAlertsExpanded: ReturnType<
    typeof useTiposDocumentalesTabState
  >["setAlertsExpanded"];
  alertsExpanded: ReturnType<
    typeof useTiposDocumentalesTabState
  >["alertsExpanded"];
  alertaColumns: ReturnType<
    typeof useTiposDocumentalesTabActions
  >["alertaColumns"];
}

export function TiposDocumentalesCard({
  alertas,
  setAlertsExpanded,
  alertsExpanded,
  alertaColumns,
}: TiposDocumentalesCardProps) {
  return (
    <Card
      className={cn(
        "gap-0 overflow-hidden py-0",
        alertas.totalVencidos > 0
          ? "border-destructive/35 bg-destructive/[0.02]"
          : "border-amber-500/40 bg-amber-500/[0.02]",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-2 text-xs">
          <AlertTriangle
            className={cn(
              "size-3.5 shrink-0",
              alertas.totalVencidos > 0
                ? "text-destructive"
                : "text-amber-600 dark:text-amber-400",
            )}
          />
          <span className="font-medium text-foreground">
            Alertas de retención
          </span>
          {alertas.totalVencidos > 0 && (
            <Badge
              variant="outline"
              className="h-5 border-destructive/35 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive tabular-nums"
            >
              {alertas.totalVencidos} vencido(s)
            </Badge>
          )}
          {alertas.totalProximos > 0 && (
            <Badge
              variant="outline"
              className="h-5 border-amber-500/35 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-700 tabular-nums dark:text-amber-400"
            >
              {alertas.totalProximos} próximo(s) (&le; 90d)
            </Badge>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 gap-1 px-2 text-[11px] text-muted-foreground"
          onClick={() => setAlertsExpanded((v) => !v)}
        >
          {alertsExpanded ? (
            <>
              Ocultar
              <ChevronUp className="size-3" />
            </>
          ) : (
            <>
              Ver ({alertas.items.length})
              <ChevronDown className="size-3" />
            </>
          )}
        </Button>
      </div>

      {alertsExpanded && (
        <CardContent className="border-t border-border/60 p-2.5">
          <DataTable
            columns={alertaColumns}
            data={alertas.items}
            getRowId={(alerta) => alerta.documentoId}
            showColumnToggle={false}
            tableClassName={COMPACT_TABLE_CLASS}
            initialPageSize={5}
            pageSizeOptions={[5, 10, 25]}
          />
        </CardContent>
      )}
    </Card>
  );
}
