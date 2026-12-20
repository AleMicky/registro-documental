import { WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAlfrescoHealth } from "../hooks/useAlfrescoHealth";

interface AlfrescoStatusBadgeProps {
  compact?: boolean;
}

export function AlfrescoStatusBadge({
  compact = false,
}: AlfrescoStatusBadgeProps) {
  const { data } = useAlfrescoHealth();

  if (data?.status === "up") {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="outline"
            className="h-8 gap-2 rounded-lg border-emerald-500/25 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-400"
          >
            <span className="relative flex size-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-50" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            </span>
            <span className={compact ? "hidden lg:inline" : undefined}>
              Alfresco conectado
            </span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          Repositorio Alfresco operativo
        </TooltipContent>
      </Tooltip>
    );
  }

  if (data?.status === "down") {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="destructive"
            className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium"
          >
            <WifiOff className="size-3.5 shrink-0" />
            <span className={compact ? "hidden lg:inline" : undefined}>
              Alfresco desconectado
            </span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          No se pudo establecer conexión con el repositorio Alfresco
        </TooltipContent>
      </Tooltip>
    );
  }

  return null;
}
