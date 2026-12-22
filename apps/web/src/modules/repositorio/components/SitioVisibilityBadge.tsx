import { Globe, Lock, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { VISIBILITY_LABELS } from "../types/sitios.types";

interface SitioVisibilityBadgeProps {
  visibility: string;
  compact?: boolean;
}

export function SitioVisibilityBadge({
  visibility,
  compact = false,
}: SitioVisibilityBadgeProps) {
  const label = VISIBILITY_LABELS[visibility] ?? visibility;

  if (visibility === "PRIVATE") {
    return (
      <Badge
        variant="outline"
        className={cn(
          "shrink-0 gap-1 border-primary/30 bg-primary/8 font-medium text-primary",
          compact ? "h-4.5 px-1.5 text-[10px]" : "h-5 px-2 text-[11px]",
        )}
      >
        <Lock className="size-2.5 shrink-0" />
        {label}
      </Badge>
    );
  }

  if (visibility === "MODERATED") {
    return (
      <Badge
        variant="outline"
        className={cn(
          "shrink-0 gap-1 border-amber-500/35 bg-amber-500/10 font-medium text-amber-700 dark:text-amber-400",
          compact ? "h-4.5 px-1.5 text-[10px]" : "h-5 px-2 text-[11px]",
        )}
      >
        <Shield className="size-2.5 shrink-0" />
        {label}
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        "shrink-0 gap-1 border-emerald-500/30 bg-emerald-500/10 font-medium text-emerald-700 dark:text-emerald-400",
        compact ? "h-4.5 px-1.5 text-[10px]" : "h-5 px-2 text-[11px]",
      )}
    >
      <Globe className="size-2.5 shrink-0" />
      {label}
    </Badge>
  );
}
