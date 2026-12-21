import { PageContainer } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";

export function DocumentoFormSkeleton() {
  return (
    <PageContainer className="space-y-3">
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-8 rounded-lg" />
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-72" />
        </div>
      </div>
      <div className="grid gap-3.5 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="space-y-3.5">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </PageContainer>
  );
}
