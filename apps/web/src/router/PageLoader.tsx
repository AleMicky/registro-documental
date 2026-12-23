import { Skeleton } from "@/components/ui/skeleton";

export function PageLoader() {
  return (
    <div className="w-full space-y-4 p-6" role="status" aria-label="Cargando">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
