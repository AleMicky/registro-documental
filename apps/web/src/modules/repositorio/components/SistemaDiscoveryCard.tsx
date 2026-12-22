import { Cpu, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AlfrescoDiscoveryInfo } from "../types/sistema.types";

interface SistemaDiscoveryCardProps {
  discovery: AlfrescoDiscoveryInfo;
}

export function SistemaDiscoveryCard({ discovery }: SistemaDiscoveryCardProps) {
  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="gap-0.5 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
          <Cpu className="size-4 text-primary" />
          Información del Servidor Alfresco (Discovery)
        </CardTitle>
        <CardDescription className="text-xs">
          Edición, versión y módulos AMP instalados en la instancia conectada.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 p-4 sm:p-5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default" className="font-mono text-[11px]">
            {discovery.edition} {discovery.version.display}
          </Badge>
          {discovery.status?.isAuditEnabled && (
            <Badge variant="outline" className="text-[10px]">
              Auditoría activa
            </Badge>
          )}
          {discovery.status?.isQuickShareEnabled && (
            <Badge variant="outline" className="text-[10px]">
              QuickShare activo
            </Badge>
          )}
          {discovery.status?.isThumbnailGenerationEnabled && (
            <Badge variant="outline" className="text-[10px]">
              Rendiciones activas
            </Badge>
          )}
        </div>

        {discovery.modules.length > 0 && (
          <div className="space-y-1.5">
            <p className="flex items-center gap-1 font-medium text-muted-foreground">
              <Package className="size-3.5" />
              Módulos instalados ({discovery.modules.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {discovery.modules.map((mod) => (
                <Badge
                  key={mod.id}
                  variant="secondary"
                  className="font-mono text-[10px] font-normal"
                >
                  {mod.title ?? mod.id} {mod.version ? `v${mod.version}` : ""}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
