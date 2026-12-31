import { Folder, Loader2 } from "lucide-react";
import { useMyAlfrescoSpaces } from "@/modules/alfresco";
import type { Documento } from "@/modules/documentos/types";
import { leerUbicacion } from "@/modules/documentos/utils/ubicacion-documento";

interface UbicacionCellProps {
  documento: Documento;
  isOpening: boolean;
  onGoToFolder: (documento: Documento) => void;
}

/** Carpeta y sitio del documento; al pulsar abre la carpeta. */
export function UbicacionCell({
  documento,
  isOpening,
  onGoToFolder,
}: UbicacionCellProps) {
  const sites = useMyAlfrescoSpaces().data;
  const ubicacion = leerUbicacion(documento.alfrescoPath);
  if (!ubicacion) return <span className="text-muted-foreground">—</span>;

  const { siteId, carpetas } = ubicacion;
  const sitio = sites?.find((site) => site.id === siteId)?.title ?? siteId;
  const Icon = isOpening ? Loader2 : Folder;

  return (
    <button
      type="button"
      disabled={isOpening}
      title={`Ir a la carpeta: ${[sitio, ...carpetas].join(" / ")}`}
      onClick={(event) => {
        event.stopPropagation();
        onGoToFolder(documento);
      }}
      className="group/ubicacion flex max-w-48 min-w-0 items-center gap-2 rounded-md text-left"
    >
      <Icon
        className={
          isOpening
            ? "size-4 shrink-0 animate-spin text-muted-foreground"
            : "size-4 shrink-0 fill-amber-500/25 text-amber-500"
        }
      />
      <span className="min-w-0">
        <span className="block truncate text-xs text-foreground group-hover/ubicacion:underline">
          {carpetas.at(-1) ?? sitio}
        </span>
        {carpetas.length > 0 && (
          <span className="block truncate text-[11px] text-muted-foreground">
            {sitio}
          </span>
        )}
      </span>
    </button>
  );
}
