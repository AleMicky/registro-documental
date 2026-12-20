import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { type ToastVariant, useToastStore } from "@/lib/toast";
import { cn } from "@/lib/utils";

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    icon: typeof CheckCircle2;
    iconClassName: string;
    borderClassName: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    iconClassName: "text-emerald-600 dark:text-emerald-400",
    borderClassName: "border-emerald-500/25 dark:border-emerald-400/25",
  },
  error: {
    icon: AlertCircle,
    iconClassName: "text-destructive",
    borderClassName: "border-destructive/30",
  },
  warning: {
    icon: AlertTriangle,
    iconClassName: "text-amber-600 dark:text-amber-400",
    borderClassName: "border-amber-500/30 dark:border-amber-400/30",
  },
  info: {
    icon: Info,
    iconClassName: "text-primary",
    borderClassName: "border-primary/25",
  },
};

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismissToast = useToastStore((state) => state.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notificaciones"
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
    >
      {toasts.map((item) => {
        const style = VARIANT_STYLES[item.variant];
        const Icon = style.icon;

        return (
          <div
            key={item.id}
            role={item.variant === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border bg-card/95 p-3.5 text-card-foreground shadow-lg backdrop-blur-md animate-in fade-in-0 slide-in-from-bottom-2 duration-200",
              style.borderClassName,
            )}
          >
            <Icon className={cn("mt-0.5 size-4 shrink-0", style.iconClassName)} />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-medium leading-snug text-foreground">
                {item.title}
              </p>
              {item.description && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Cerrar notificación"
              className="rounded-md p-1 text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
