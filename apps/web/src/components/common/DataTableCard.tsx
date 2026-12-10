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
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-base">{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {filters}
        </div>
      </CardHeader>

      <CardContent>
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
