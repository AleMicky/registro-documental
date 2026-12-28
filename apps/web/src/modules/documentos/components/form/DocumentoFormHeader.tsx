import { ArrowLeft, Eye } from "lucide-react";
import { Stepper, type StepperStep } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FormPageMeta } from "./documento-form.constants";

interface DocumentoFormHeaderProps {
  meta: FormPageMeta;
  steps?: StepperStep[];
  isSubmitting: boolean;
  canPreview: boolean;
  onBack: () => void;
  onPreview: () => void;
}

export function DocumentoFormHeader({
  meta,
  steps,
  isSubmitting,
  canPreview,
  onBack,
  onPreview,
}: DocumentoFormHeaderProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="mt-0.5 size-8 shrink-0 rounded-lg"
          onClick={onBack}
          disabled={isSubmitting}
          aria-label="Volver a documentos"
          title="Volver a documentos"
        >
          <ArrowLeft className="size-4" />
        </Button>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              {meta.title}
            </h1>
            <Badge
              variant="secondary"
              className="h-5 px-2 font-mono text-[11px] font-medium"
            >
              {meta.badge}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {(steps || canPreview) && (
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {steps && <Stepper steps={steps} />}
          {canPreview && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={onPreview}
            >
              <Eye className="size-3.5" />
              Vista previa
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
