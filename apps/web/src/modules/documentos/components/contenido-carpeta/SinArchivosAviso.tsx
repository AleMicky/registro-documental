import { FileText, Upload } from "lucide-react";

interface SinArchivosAvisoProps {
  canModify: boolean;
  onUpload: () => void;
}

/** Carpeta que solo tiene subcarpetas. */
export function SinArchivosAviso({
  canModify,
  onUpload,
}: SinArchivosAvisoProps) {
  const Icon = canModify ? Upload : FileText;

  return (
    <div className="px-3 pb-3">
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/15 px-4 py-8 text-center">
        <Icon className="size-5 text-muted-foreground/75" />
        <p className="text-xs text-muted-foreground">
          {canModify
            ? "No hay archivos en esta carpeta. Arrástralos hasta aquí o"
            : "No hay archivos en esta carpeta."}
          {canModify && (
            <button
              type="button"
              onClick={onUpload}
              className="ml-1 font-medium text-primary underline-offset-4 hover:underline"
            >
              sube uno desde tu equipo
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
