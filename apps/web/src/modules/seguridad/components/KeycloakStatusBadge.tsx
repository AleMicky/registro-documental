import { CheckCircle2, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useKeycloakHealthQuery } from "../hooks/useSeguridad";

interface KeycloakStatusBadgeProps {
  enabled?: boolean;
}

export function KeycloakStatusBadge({
  enabled = true,
}: KeycloakStatusBadgeProps) {
  const { data } = useKeycloakHealthQuery(enabled);

  if (!enabled || !data) {
    return null;
  }

  if (data.status === "up") {
    return (
      <Badge
        variant="outline"
        className="gap-1 text-emerald-600"
        title={data.message}
      >
        <CheckCircle2 className="size-3.5" />
        Keycloak conectado ({data.realm})
      </Badge>
    );
  }

  return (
    <Badge variant="destructive" className="gap-1" title={data.message}>
      <WifiOff className="size-3.5" />
      Keycloak sin acceso admin
    </Badge>
  );
}
