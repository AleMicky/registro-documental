import { Folder, Loader2 } from "lucide-react";
import type { SearchDocumentItem } from "@/modules/documentos";
import type { BusquedaOpciones } from "../../hooks/useBusquedaOpciones";
import { leerUbicacion } from "../../utils/ubicacion";

interface CarpetaCellProps {
  item: SearchDocumentItem;
  sitios: BusquedaOpciones["sitios"];
  abriendo: boolean;
  onAbrir: (nodeId: string) => void;
}

/** Carpeta donde está guardado el archivo y, debajo, su sitio. */
export function CarpetaCell({
  item,
  sitios,
  abriendo,
  onAbrir,
}: CarpetaCellProps) {
  const ruta = item.alfrescoPath;
  const ubicacion = leerUbicacion(ruta);
  if (!ubicacion) {
    return <span className="text-xs text-muted-foreground/60">—</span>;
  }
  const { sitioId, carpetas } = ubicacion;
  const sitio = sitios.find((s) => s.value === sitioId)?.label ?? sitioId;
  const nombre = carpetas.join(" › ") || "Carpeta principal";
  const Icono = abriendo ? Loader2 : Folder;

  return (
    <div className="flex min-w-0 items-start gap-1.5" title={ruta ?? undefined}>
      <Icono
        className={`mt-0.5 size-3.5 shrink-0 text-muted-foreground ${abriendo ? "animate-spin" : ""}`}
      />
      <div className="min-w-0">
        {sitioId ? (
          <button
            type="button"
            disabled={abriendo}
            aria-label={`Abrir carpeta ${nombre}`}
            onClick={(event) => {
              event.stopPropagation();
              onAbrir(item.alfrescoNodeId);
            }}
            className="text-left text-xs break-words text-primary underline-offset-2 hover:underline focus-visible:underline"
          >
            {nombre}
          </button>
        ) : (
          <p className="text-xs break-words text-foreground">{nombre}</p>
        )}
        <p className="text-[11px] break-words text-muted-foreground">
          {sitio ?? "Fuera de los sitios"}
        </p>
      </div>
    </div>
  );
}
