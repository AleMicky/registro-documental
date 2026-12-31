import { FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SelectedSpaceFolder } from "../../types";

interface Props {
  folder: SelectedSpaceFolder;
  /** Ausente si ya no se puede cambiar. */
  onChange?: () => void;
}

/** Carpeta donde quedará el lote, siempre a la vista. */
export function CargaMasivaDestinoActual({ folder, onChange }: Props) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs">
      <FolderOpen className="size-4 shrink-0 text-amber-500" />
      <span className="sr-only">Destino:</span>
      <span className="min-w-0 font-medium break-words">
        {folder.displayPath}
      </span>
      {onChange && (
        <Button
          type="button"
          size="sm"
          variant="link"
          className="h-8 px-1 text-xs"
          aria-label="Cambiar carpeta destino"
          onClick={onChange}
        >
          Cambiar
        </Button>
      )}
    </div>
  );
}
