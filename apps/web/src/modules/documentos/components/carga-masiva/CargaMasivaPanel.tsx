import type { ReactNode } from "react";
import { Stepper, type StepperStep } from "@/components/common";

interface Props {
  steps: StepperStep[];
  /** Carpeta elegida, junto a los pasos. */
  destino?: ReactNode;
  /** Barra con la acción principal, al pie. */
  acciones: ReactNode;
  children: ReactNode;
}

/** Área de trabajo única: pasos arriba, contenido y acción al pie. */
export function CargaMasivaPanel({
  steps,
  destino,
  acciones,
  children,
}: Props) {
  return (
    // Sin overflow-hidden: la barra del pie se queda fija al desplazarse.
    <div className="flex min-w-0 flex-1 flex-col rounded-xl border border-border/80 bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border/70 px-4 py-2.5">
        <Stepper steps={steps} />
        {destino}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      {acciones}
    </div>
  );
}
