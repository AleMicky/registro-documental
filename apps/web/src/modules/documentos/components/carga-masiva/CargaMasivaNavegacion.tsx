import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  onBack?: () => void;
  onNext?: () => void;
  /** Motivo por el que aún no se puede continuar. */
  blockedReason?: string | null;
  disabled?: boolean;
}

export function CargaMasivaNavegacion({
  onBack,
  onNext,
  blockedReason,
  disabled = false,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        {onBack && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 px-3 text-xs"
            disabled={disabled}
            onClick={onBack}
          >
            <ArrowLeft className="size-3.5" />
            Anterior
          </Button>
        )}
      </div>

      {onNext && (
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          {blockedReason && (
            <span className="min-w-0 text-xs text-muted-foreground">
              {blockedReason}
            </span>
          )}
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5 px-3.5 text-xs"
            disabled={disabled || Boolean(blockedReason)}
            onClick={onNext}
          >
            Continuar
            <ArrowRight className="size-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}
