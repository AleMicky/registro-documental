import { Skeleton } from "@/components/ui/skeleton";

interface TableSkeletonProps {
  rows?: number;
  rowClassName?: string;
}

const ROW_WIDTHS = [
  ["w-24", "w-48", "w-20", "w-32", "w-16"],
  ["w-20", "w-56", "w-24", "w-28", "w-16"],
  ["w-28", "w-44", "w-20", "w-36", "w-16"],
  ["w-24", "w-52", "w-20", "w-24", "w-16"],
  ["w-20", "w-40", "w-24", "w-32", "w-16"],
];

export function TableSkeleton({ rows = 5, rowClassName }: TableSkeletonProps) {
  if (rowClassName) {
    return (
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, index) => (
          <Skeleton key={index} className={rowClassName} />
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border/75 bg-background">
      <div className="flex items-center justify-between gap-4 border-b border-border/70 bg-muted/40 px-4 py-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-36" />
        <Skeleton className="hidden h-3 w-20 sm:block" />
        <Skeleton className="hidden h-3 w-28 md:block" />
        <Skeleton className="h-3 w-16" />
      </div>

      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, index) => {
          const cols = ROW_WIDTHS[index % ROW_WIDTHS.length];
          return (
            <div
              key={index}
              className="flex items-center justify-between gap-4 px-4 py-3.5"
            >
              <Skeleton className={`h-4 ${cols[0]}`} />
              <Skeleton className={`h-4 max-w-[40%] flex-1 ${cols[1]}`} />
              <Skeleton
                className={`hidden h-5 rounded-full sm:block ${cols[2]}`}
              />
              <Skeleton className={`hidden h-4 md:block ${cols[3]}`} />
              <Skeleton className={`h-7 rounded-md ${cols[4]}`} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
