import { X } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BulkRowItem } from "../../types";
import { getFileTypeVisual } from "../../utils/file.utils";
import { useGrid } from "./grid-context";

export function ArchivoCelda({ row }: { row: BulkRowItem }) {
  const { isUploading, onRemoveRow } = useGrid();
  const visual = getFileTypeVisual(row.file.name, row.file.type);
  const FileIcon = visual.icon;

  return (
    <div className="flex items-center justify-between gap-1.5 px-2">
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded border",
            visual.containerClass,
          )}
          title={visual.extLabel}
        >
          <FileIcon className="size-3" />
        </span>
        <span className="min-w-0 text-xs font-medium break-all whitespace-normal">
          {row.file.name}
        </span>
        <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
          {formatBytes(row.file.size)}
        </span>
      </div>

      {!isUploading && row.status !== "uploading" && (
        <button
          type="button"
          onClick={() => onRemoveRow(row.id)}
          title="Quitar fila"
          aria-label={`Quitar ${row.file.name}`}
          className="shrink-0 rounded p-0.5 text-muted-foreground/70 opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive focus:opacity-100"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
