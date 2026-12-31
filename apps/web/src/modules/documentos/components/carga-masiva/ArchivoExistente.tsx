import { Eye } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ModificadoPor } from "@/modules/alfresco";
import type { FolderDocumentItem } from "../../types";
import { getFileTypeVisual } from "../../utils/file.utils";
import { EstadoDocumentoBadge } from "../EstadoDocumentoBadge";
import { SinFichaBadge } from "../SinFichaBadge";

interface Props {
  item: FolderDocumentItem;
  onVer: () => void;
}

/** Fila de un archivo que ya está en la carpeta; al pulsarla se previsualiza. */
export function ArchivoExistente({ item, onVer }: Props) {
  const { documento: doc, nombreArchivo } = item;
  const visual = getFileTypeVisual(nombreArchivo, item.mimeType);
  const FileIcon = visual.icon;
  // El nombre del archivo va primero: es lo que se compara con lo que se subirá.
  const detalle = [
    doc?.codigo,
    doc?.titulo !== nombreArchivo && doc?.titulo,
    formatBytes(item.tamanoBytes),
  ].filter(Boolean);

  return (
    <li>
      <button
        type="button"
        onClick={onVer}
        title="Vista previa"
        className="group flex w-full min-w-0 items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-muted/45"
      >
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md border",
            visual.containerClass,
          )}
        >
          <FileIcon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium break-all">
            {nombreArchivo}
          </span>
          <span className="block text-[11px] break-words text-muted-foreground">
            {detalle.join(" · ")}
          </span>
          <ModificadoPor fecha={item.modifiedAt} usuario={item.modifiedBy} />
        </span>
        <span className="shrink-0">
          {doc ? <EstadoDocumentoBadge estado={doc.estado} /> : <SinFichaBadge />}
        </span>
        <Eye
          className="size-4 shrink-0 text-muted-foreground/60 group-hover:text-foreground"
          aria-hidden
        />
      </button>
    </li>
  );
}
