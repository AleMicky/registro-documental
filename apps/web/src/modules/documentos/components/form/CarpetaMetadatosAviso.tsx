import { Tags } from "lucide-react";

interface CarpetaMetadatosAvisoProps {
  heredadoDe?: string | null;
  obligatorios: number;
}

export function CarpetaMetadatosAviso({
  heredadoDe,
  obligatorios,
}: CarpetaMetadatosAvisoProps) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground">
      <Tags className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="space-y-0.5">
        <p className="font-medium">
          Metadatos por carpeta activos
          {heredadoDe ? ` (heredados de "${heredadoDe}")` : ""}
        </p>
        <p className="text-xs text-muted-foreground">
          Se precargaron los valores por defecto configurados para esta carpeta.
          {obligatorios > 0 && ` Campos obligatorios: ${obligatorios}.`}
        </p>
      </div>
    </div>
  );
}
