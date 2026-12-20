import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export type ActiveStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export const COMPACT_TABLE_CLASS =
  "text-xs [&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-1.5";

export const COMPACT_SEARCH_CLASS =
  "w-full sm:w-56 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2 [&_svg]:size-3.5";

export function CompactCatalogCard({
  toolbar,
  children,
  className,
}: {
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("gap-0 border-border/80 py-0", className)}>
      {toolbar && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3 py-2">
          {toolbar}
        </div>
      )}
      <CardContent className="p-2.5 sm:p-3">{children}</CardContent>
    </Card>
  );
}

interface CatalogStatusBadgeProps {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
}

export function CatalogStatusBadge({
  active,
  activeLabel = "Activo",
  inactiveLabel = "Inactivo",
}: CatalogStatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-5 gap-1.5 px-1.5 text-[11px] font-medium",
        active
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-border bg-muted/60 text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          active ? "bg-emerald-500" : "bg-muted-foreground/50",
        )}
      />
      {active ? activeLabel : inactiveLabel}
    </Badge>
  );
}

interface StatusFilterPillsProps {
  value: ActiveStatusFilter;
  onChange: (next: ActiveStatusFilter) => void;
  totalCount: number;
  activeCount: number;
  inactiveCount: number;
  labels?: {
    all?: string;
    active?: string;
    inactive?: string;
  };
}

export function StatusFilterPills({
  value,
  onChange,
  totalCount,
  activeCount,
  inactiveCount,
  labels,
}: StatusFilterPillsProps) {
  const options: Array<{
    value: ActiveStatusFilter;
    label: string;
    count: number;
  }> = [
    { value: "ALL", label: labels?.all ?? "Todos", count: totalCount },
    { value: "ACTIVE", label: labels?.active ?? "Activos", count: activeCount },
    {
      value: "INACTIVE",
      label: labels?.inactive ?? "Inactivos",
      count: inactiveCount,
    },
  ];

  return (
    <div
      role="group"
      aria-label="Filtrar por estado"
      className="inline-flex h-8 items-center gap-0.5 rounded-md border border-border/80 bg-muted/45 p-0.5"
    >
      {options.map((opt) => {
        const isActive = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={isActive}
            className={cn(
              "inline-flex h-full items-center gap-1 rounded-sm px-2 text-[11px] font-medium transition-all",
              isActive
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>{opt.label}</span>
            <span
              className={cn(
                "rounded-full px-1 text-[10px] tabular-nums",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {opt.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface SwitchCardProps {
  id?: string;
  title: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function SwitchCard({
  id,
  title,
  description,
  checked,
  onCheckedChange,
  disabled = false,
  className,
}: SwitchCardProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 transition-colors select-none",
        checked
          ? "border-primary/30 bg-primary/[0.03]"
          : "border-border/80 bg-background hover:bg-muted/30",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <div className="min-w-0">
        <div className="text-xs font-medium text-foreground">{title}</div>
        {description && (
          <div className="text-[11px] leading-tight text-muted-foreground">
            {description}
          </div>
        )}
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
      />
    </label>
  );
}

interface FormSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function FormSection({
  title,
  description,
  children,
  className,
}: FormSectionProps) {
  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="border-b border-border/60 pb-1">
        <h4 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {title}
        </h4>
        {description && (
          <p className="text-[11px] text-muted-foreground/85">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}
