import { CheckCircle2, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAlfrescoHealth } from "../hooks/useAlfrescoHealth";

export function AlfrescoStatusBadge() {
  const { data } = useAlfrescoHealth();

  if (data?.status === "up") {
    return (
      <Badge variant="outline" className="gap-1 text-emerald-600">
        <CheckCircle2 className="size-3.5" />
        Alfresco conectado
      </Badge>
    );
  }

  if (data?.status === "down") {
    return (
      <Badge variant="destructive" className="gap-1">
        <WifiOff className="size-3.5" />
        Alfresco desconectado
      </Badge>
    );
  }

  return null;
}
