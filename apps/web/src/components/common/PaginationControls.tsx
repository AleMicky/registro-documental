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

  return (
    <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
      <span>
        Página {meta.page} de {meta.totalPages}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(Math.max(1, meta.page - 1))}
        >
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Siguiente
        </Button>
      </div>
    </div>
  );
}
