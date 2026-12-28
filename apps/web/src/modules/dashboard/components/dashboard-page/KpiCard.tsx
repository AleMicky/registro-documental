import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface KpiCardProps {
  label: string;
  value: ReactNode;
  hint: string;
  icon: ReactNode;
  iconClassName: string;
  isLoading: boolean;
  to?: string;
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  iconClassName,
  isLoading,
  to,
}: KpiCardProps) {
  const card = (
    <Card className="h-full border-border/80 transition-colors group-hover:border-primary/40">
      <CardContent className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-xs font-medium text-muted-foreground">
            {label}
          </p>
          <div
            className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${iconClassName}`}
          >
            {icon}
          </div>
        </div>
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <p className="text-2xl font-bold tracking-tight tabular-nums">
            {value}
          </p>
        )}
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );

  if (!to) return card;
  return (
    <Link
      to={to}
      className="group block min-w-0 rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {card}
    </Link>
  );
}
