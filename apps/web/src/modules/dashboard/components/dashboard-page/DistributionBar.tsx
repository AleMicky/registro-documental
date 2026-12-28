import { Link } from "react-router-dom";

interface DistributionBarProps {
  label: string;
  count: number;
  total: number;
  barClassName: string;
  to?: string;
}

export function DistributionBar({
  label,
  count,
  total,
  barClassName,
  to,
}: DistributionBarProps) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  const content = (
    <>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="min-w-0 truncate font-medium" title={label}>
          {label}
        </span>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {count} <span className="text-[11px]">({pct}%)</span>
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${barClassName}`}
          style={{ width: `${Math.max(pct, 2)}%` }}
        />
      </div>
    </>
  );

  if (!to) return <div className="space-y-1">{content}</div>;
  return (
    <Link
      to={to}
      className="block space-y-1 rounded-md hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {content}
    </Link>
  );
}
