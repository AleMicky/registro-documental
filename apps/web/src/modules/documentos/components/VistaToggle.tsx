import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDocumentosNavStore } from "@/store";

const OPTIONS = [
  { layout: "list", label: "Vista de lista", icon: List },
  { layout: "grid", label: "Vista de cuadrícula", icon: LayoutGrid },
] as const;

export function VistaToggle() {
  const current = useDocumentosNavStore((state) => state.layout);
  const setLayout = useDocumentosNavStore((state) => state.setLayout);

  return (
    <div className="inline-flex rounded-lg border border-border/80 bg-muted/40 p-0.5">
      {OPTIONS.map(({ layout, label, icon: Icon }) => (
        <button
          key={layout}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={current === layout}
          onClick={() => setLayout(layout)}
          className={cn(
            "flex size-7 items-center justify-center rounded-md transition-colors",
            current === layout
              ? "bg-background text-foreground shadow-2xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5" />
        </button>
      ))}
    </div>
  );
}
