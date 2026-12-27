import { Loader2, Save } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FormSaveBarProps {
  isDirty: boolean;
  isSaving: boolean;
  onDiscard: () => void;
  saveLabel?: string;
  /** Acciones secundarias del formulario. */
  children?: ReactNode;
}

/** Barra de guardado fija al pie de formularios largos. Va dentro del <form>. */
export function FormSaveBar({
  isDirty,
  isSaving,
  onDiscard,
  saveLabel = "Guardar cambios",
  children,
}: FormSaveBarProps) {
  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card/95 px-4 py-2.5 shadow-md backdrop-blur-sm">
      <p
        role="status"
        className="flex items-center gap-2 text-xs text-muted-foreground"
      >
        <span
          className={cn(
            "size-2 rounded-full",
            isDirty ? "bg-amber-500" : "bg-emerald-500",
          )}
        />
        {isDirty ? "Hay cambios sin guardar" : "Sin cambios pendientes"}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 text-xs"
          disabled={!isDirty || isSaving}
          onClick={onDiscard}
        >
          Descartar
        </Button>
        <Button
          type="submit"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={!isDirty || isSaving}
        >
          {isSaving ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
