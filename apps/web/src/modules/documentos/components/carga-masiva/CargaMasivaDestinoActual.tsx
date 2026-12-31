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
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-3.5 py-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <FolderOpen className="size-5 shrink-0 text-amber-500" />
        <div className="min-w-0">
          <p className="text-xs font-semibold break-words">
            <span className="font-normal text-muted-foreground">Destino: </span>
            {folder.folderName}
          </p>
          <p className="text-[11px] break-words text-muted-foreground">
            {folder.displayPath}
          </p>
        </div>
      </div>
      {onChange && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 px-3 text-xs"
          onClick={onChange}
        >
          Cambiar
        </Button>
      )}
    </div>
  );
}
