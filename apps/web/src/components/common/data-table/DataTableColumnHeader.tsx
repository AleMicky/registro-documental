import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DataTableColumn, RowData } from "./features";

interface DataTableColumnHeaderProps<TData extends RowData, TValue> {
  column: DataTableColumn<TData, TValue>;
  title: string;
  align?: "left" | "center" | "right";
  className?: string;
}

export function DataTableColumnHeader<TData extends RowData, TValue>({
  column,
  title,
  align = "left",
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const alignClasses =
    align === "right"
      ? "justify-end"
      : align === "center"
        ? "justify-center"
        : "justify-start";

  if (!column.getCanSort()) {
    return (
      <div className={cn("flex items-center", alignClasses, className)}>
        <span>{title}</span>
      </div>
    );
  }

  const sorted = column.getIsSorted();

  return (
    <div className={cn("flex items-center", alignClasses, className)}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={cn(
          "-mx-2 h-7 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase hover:bg-muted/70 hover:text-foreground",
          sorted && "text-foreground",
        )}
        onClick={column.getToggleSortingHandler()}
      >
        <span>{title}</span>
        {sorted === "asc" ? (
          <ArrowUp className="ml-1 size-3.5 text-primary" />
        ) : sorted === "desc" ? (
          <ArrowDown className="ml-1 size-3.5 text-primary" />
        ) : (
          <ArrowUpDown className="ml-1 size-3 opacity-50" />
        )}
      </Button>
    </div>
  );
}
