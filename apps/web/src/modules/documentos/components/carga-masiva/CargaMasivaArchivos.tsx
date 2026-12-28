import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { getFileTypeVisual } from "../../utils/file.utils";

interface Props {
  rows: BulkRowItem[];
  columns: BulkColumnDef[];
  disabled: boolean;
  onRemove: (rowId: string) => void;
}

/** Paso 2: archivos agregados y los datos que pide la carpeta. */
export function CargaMasivaArchivos({
  rows,
  columns,
  disabled,
  onRemove,
}: Props) {
  if (rows.length === 0) return null;
  const total = rows.reduce((suma, row) => suma + row.file.size, 0);

  return (
    <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
      <div className="space-y-1.5 border-b border-border/70 bg-muted/30 px-3.5 py-2.5">
        <h2 className="text-xs font-semibold">
          {rows.length} archivo(s) · {formatBytes(total)}
        </h2>
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-muted-foreground">
            Datos a completar en la revisión:
          </span>
          {columns.map((col) => (
            <Badge
              key={col.key}
              variant="outline"
              className="h-5 px-1.5 text-[11px] font-normal"
            >
              {col.label}
              {col.required && <span className="text-destructive">*</span>}
            </Badge>
          ))}
        </div>
      </div>

      <ul className="max-h-[45vh] divide-y divide-border/60 overflow-y-auto">
        {rows.map((row) => {
          const visual = getFileTypeVisual(row.file.name, row.file.type);
          const FileIcon = visual.icon;
          return (
            <li key={row.id} className="flex items-center gap-2.5 px-3.5 py-2">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-md border",
                  visual.containerClass,
                )}
              >
                <FileIcon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium break-all">{row.file.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {visual.extLabel} · {formatBytes(row.file.size)} · Modificado
                  el {new Date(row.file.lastModified).toLocaleDateString("es")}
                </p>
              </div>
              <button
                type="button"
                disabled={disabled || row.status === "success"}
                onClick={() => onRemove(row.id)}
                aria-label={`Quitar ${row.file.name}`}
                title="Quitar archivo"
                className="shrink-0 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
              >
                <X className="size-3.5" />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
