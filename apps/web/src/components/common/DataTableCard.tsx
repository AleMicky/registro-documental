import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { PaginationMeta } from "@/types/pagination.types";
import { ErrorAlert } from "./ErrorAlert";
import { PaginationControls } from "./PaginationControls";
import { TableSkeleton } from "./TableSkeleton";

interface DataTableCardProps {
  title: string;
  description?: string;
  filters?: ReactNode;
  isLoading?: boolean;
  errorMessage?: string | null;
  meta?: PaginationMeta;
  onPageChange?: (page: number) => void;
  children: ReactNode;
}

export function DataTableCard({
  title,
  description,
  filters,
  isLoading = false,
  errorMessage,
  meta,
  onPageChange,
  children,
}: DataTableCardProps) {
  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="border-b border-border/70 px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-base">{title}</CardTitle>
            {description && (
              <CardDescription className="text-xs">
                {description}
              </CardDescription>
            )}
          </div>
          {filters && (
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {filters}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6">
        {isLoading ? (
          <TableSkeleton />
        ) : errorMessage ? (
          <ErrorAlert message={errorMessage} />
        ) : (
          <>
            {children}
            {meta && onPageChange && (
              <PaginationControls meta={meta} onPageChange={onPageChange} />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
