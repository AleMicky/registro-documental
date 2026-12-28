import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepperStep {
  label: string;
  status: "done" | "current" | "pending";
}

export function Stepper({ steps }: { steps: StepperStep[] }) {
  return (
    <ol className="flex min-w-0 flex-wrap items-center gap-1.5">
      {steps.map((step, index) => (
        <li
          key={step.label}
          aria-current={step.status === "current" ? "step" : undefined}
          className="flex items-center gap-1.5"
        >
          {index > 0 && <span aria-hidden className="h-px w-3 bg-border" />}
          <span
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium",
              step.status === "done" &&
                "border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-400",
              step.status === "current" &&
                "border-primary/40 bg-primary/8 text-primary",
              step.status === "pending" && "border-border text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-4.5 items-center justify-center rounded-full border text-[11px] tabular-nums",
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
          </span>
        </li>
      ))}
    </ol>
  );
}
