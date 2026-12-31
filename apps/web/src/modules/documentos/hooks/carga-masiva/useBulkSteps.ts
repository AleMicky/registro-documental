import { useState } from "react";
import type { StepperStep } from "@/components/common";
import type { BulkStep } from "../../utils/carga-masiva.utils/pasoInicial";

const LABELS = ["Destino", "Archivos", "Revisión", "Registro"];

interface Params {
  initialStep: BulkStep;
  hasRows: boolean;
  /** Dato breve de cada paso: carpeta, cantidad de archivos… */
  detalles: (string | undefined)[];
  /** Con la carga en curso no se cambia de paso. */
  bloqueado: boolean;
  onIr: () => void;
}

export function useBulkSteps({
  initialStep,
  hasRows,
  detalles,
  bloqueado,
  onIr,
}: Params) {
  const [selected, setSelected] = useState<BulkStep>(initialStep);
  // Sin archivos (lote vaciado) no hay nada que revisar.
  const sinLote = !hasRows && selected > 2;
  const step: BulkStep = sinLote ? 2 : selected;
  // Que al agregar otros archivos no salte de nuevo al paso anterior.
  if (sinLote) setSelected(2);

  const irA = (destino: BulkStep) => {
    onIr();
    setSelected(destino);
  };

  const steps: StepperStep[] = LABELS.map((label, index) => {
    const numero = (index + 1) as BulkStep;
    return {
      label,
      detail: detalles[index],
      status:
        numero < step ? "done" : numero === step ? "current" : "pending",
      onSelect:
        numero < step && !bloqueado ? () => irA(numero) : undefined,
    };
  });

  return { step, steps, irA };
}
