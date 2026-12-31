import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepperStep {
  label: string;
  status: "done" | "current" | "pending";
  /** Dato breve junto al nombre del paso. */
  detail?: string;
  /** Si está, el paso se puede abrir con un clic. */
  onSelect?: () => void;
}

export function Stepper({ steps }: { steps: StepperStep[] }) {
  return (
    <ol className="flex min-w-0 flex-wrap items-center gap-1.5">
      {steps.map((step, index) => {
        const className = cn(
          "flex h-8 min-w-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium",
          step.status === "done" &&
            "border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-400",
          step.status === "current" &&
            "border-primary/40 bg-primary/8 text-primary",
          step.status === "pending" && "border-border text-muted-foreground",
        );
        const contenido = (
          <>
            <span
              className={cn(
                "flex size-4.5 shrink-0 items-center justify-center rounded-full border text-[11px] tabular-nums",
                step.status === "current"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-current",
              )}
            >
              {step.status === "done" ? (
                <Check className="size-3" />
              ) : (
                index + 1
              )}
            </span>
            {step.label}
            {step.detail && (
              <span className="max-w-40 truncate font-normal opacity-80">
                · {step.detail}
              </span>
            )}
          </>
        );

        return (
          <li
            key={step.label}
            aria-current={step.status === "current" ? "step" : undefined}
            className="flex min-w-0 items-center gap-1.5"
          >
            {index > 0 && <span aria-hidden className="h-px w-3 bg-border" />}
            {step.onSelect ? (
              <button
                type="button"
                onClick={step.onSelect}
                title={`Volver a ${step.label}`}
                className={cn(
                  className,
                  "transition-colors hover:bg-emerald-500/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                )}
              >
                {contenido}
              </button>
            ) : (
              <span className={className}>{contenido}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
