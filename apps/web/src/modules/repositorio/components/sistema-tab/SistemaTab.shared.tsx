import { Database, HardDrive, Search, Server, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { SistemaServiceHealth } from "@/modules/repositorio/types/sistema.types";

export const SERVICE_ICONS: Record<string, typeof Server> = {
  postgres: Database,
  keycloak: ShieldCheck,
  alfresco: HardDrive,
  opensearch: Search,
};

export function ServiceStatusBadge({
  status,
}: {
  status: SistemaServiceHealth["status"];
}) {
  if (status === "up") {
    return (
      <Badge
        variant="outline"
        className="h-5 gap-1.5 border-emerald-500/30 bg-emerald-500/10 px-2 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
      >
        <span className="size-1.5 rounded-full bg-emerald-500" />
        Operativo
      </Badge>
    );
  }
  if (status === "degraded") {
    return (
      <Badge
        variant="outline"
        className="h-5 gap-1.5 border-amber-500/35 bg-amber-500/10 px-2 text-[10px] font-medium text-amber-700 dark:text-amber-400"
      >
        <span className="size-1.5 rounded-full bg-amber-500" />
        Degradado
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="h-5 gap-1.5 border-destructive/35 bg-destructive/10 px-2 text-[10px] font-medium text-destructive"
    >
      <span className="size-1.5 rounded-full bg-destructive" />
      Fuera de línea
    </Badge>
  );
}

export function getLatencyColor(
  latencyMs: number,
  status: SistemaServiceHealth["status"],
) {
  if (status === "down") return "text-destructive";
  if (latencyMs >= 500) return "text-destructive";
  if (latencyMs >= 150) return "text-amber-600 dark:text-amber-400";
  return "text-emerald-700 dark:text-emerald-400";
}
