import { Badge } from "@/components/ui/badge";

export type BadgeVariant = "default" | "secondary" | "outline" | "destructive";

interface StatusBadgeProps<T extends string> {
  value: T;
  labels: Record<T, string>;
  variants: Record<T, BadgeVariant>;
}

export function StatusBadge<T extends string>({
  value,
  labels,
  variants,
}: StatusBadgeProps<T>) {
  return <Badge variant={variants[value]}>{labels[value]}</Badge>;
}
