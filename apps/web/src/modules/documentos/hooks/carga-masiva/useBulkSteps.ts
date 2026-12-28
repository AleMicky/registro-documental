import { useState } from "react";
import type { StepperStep } from "@/components/common";

/** 1 Destino · 2 Archivos · 3 Revisión · 4 Registro */
export type BulkStep = 1 | 2 | 3 | 4;

const LABELS = ["Destino", "Archivos", "Revisión", "Registro"];

interface Params {
  initialStep: BulkStep;
  hasRows: boolean;
}

export function useBulkSteps({ initialStep, hasRows }: Params) {
  const [selected, setStep] = useState<BulkStep>(initialStep);
  // Sin archivos (grilla vaciada o deshecha) no hay nada que revisar.
  const step: BulkStep = !hasRows && selected > 2 ? 2 : selected;

  const steps: StepperStep[] = LABELS.map((label, index) => ({
    label,
    status:
      index + 1 < step ? "done" : index + 1 === step ? "current" : "pending",
  }));

  return { step, steps, setStep };
}
