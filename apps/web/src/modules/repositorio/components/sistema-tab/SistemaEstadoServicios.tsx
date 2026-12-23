import { Server } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  SERVICE_ICONS,
  ServiceStatusBadge,
  getLatencyColor,
} from "@/modules/repositorio/components/sistema-tab/SistemaTab.shared";
import { useSistemaTabModel } from "@/modules/repositorio/hooks/sistema-tab/useSistemaTabModel";

interface SistemaEstadoServiciosProps {
  serviceEntries: ReturnType<typeof useSistemaTabModel>["serviceEntries"];
}

export function SistemaEstadoServicios({
  serviceEntries,
}: SistemaEstadoServiciosProps) {
  return (
    <div className="space-y-2">
      <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Conectividad de servicios
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {serviceEntries.map(([key, svc]) => {
          const Icon = SERVICE_ICONS[key] ?? Server;
          return (
            <Card key={svc.name} className="gap-0 border-border/80 py-0">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg",
                        svc.status === "up" && "bg-primary/10 text-primary",
                        svc.status === "degraded" &&
                          "bg-amber-500/12 text-amber-600 dark:text-amber-400",
                        svc.status === "down" &&
                          "bg-destructive/12 text-destructive",
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {svc.name}
                      </p>
                      <p
                        className={cn(
                          "font-mono text-[11px] font-medium tabular-nums",
                          getLatencyColor(svc.latencyMs, svc.status),
                        )}
                      >
                        {svc.latencyMs} ms
                      </p>
                    </div>
                  </div>
                  <ServiceStatusBadge status={svc.status} />
                </div>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <p className="line-clamp-2 cursor-default text-xs leading-relaxed text-muted-foreground">
                      {svc.message}
                    </p>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-xs">
                    {svc.message}
                  </TooltipContent>
                </Tooltip>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
