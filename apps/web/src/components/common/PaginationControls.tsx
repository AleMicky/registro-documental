import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/types/pagination.types";

interface PaginationControlsProps {
  meta: PaginationMeta;
  onPageChange: (nextPage: number) => void;
}

export function PaginationControls({
  meta,
  onPageChange,
}: PaginationControlsProps) {
  if (meta.totalPages <= 1) return null;

  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-4 text-xs text-muted-foreground sm:flex-row">
      <span className="tabular-nums">
        Mostrando{" "}
        <span className="font-medium text-foreground">
          {from}–{to}
        </span>{" "}
        de <span className="font-medium text-foreground">{meta.total}</span>{" "}
        registros · Página{" "}
        <span className="font-medium text-foreground">{meta.page}</span> de{" "}
        <span className="font-medium text-foreground">{meta.totalPages}</span>
      </span>

      <div className="flex items-center gap-1.5">
        {meta.totalPages > 2 && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            disabled={meta.page <= 1}
            onClick={() => onPageChange(1)}
            aria-label="Primera página"
          >
            <ChevronsLeft className="size-4" />
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1 px-2.5"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(Math.max(1, meta.page - 1))}
        >
          <ChevronLeft className="size-3.5" />
          Anterior
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1 px-2.5"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(Math.min(meta.totalPages, meta.page + 1))}
        >
          Siguiente
          <ChevronRight className="size-3.5" />
        </Button>

        {meta.totalPages > 2 && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            disabled={meta.page >= meta.totalPages}
            onClick={() => onPageChange(meta.totalPages)}
            aria-label="Última página"
          >
            <ChevronsRight className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
