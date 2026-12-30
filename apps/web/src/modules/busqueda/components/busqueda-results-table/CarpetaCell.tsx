import { Folder } from "lucide-react";
import type { BusquedaOpciones } from "../../hooks/useBusquedaOpciones";
import { leerUbicacion } from "../../utils/ubicacion";

interface CarpetaCellProps {
  ruta: string | null;
  sitios: BusquedaOpciones["sitios"];
}

/** Carpeta donde está guardado el archivo y, debajo, su sitio. */
export function CarpetaCell({ ruta, sitios }: CarpetaCellProps) {
  const ubicacion = leerUbicacion(ruta);
  if (!ubicacion) {
    return <span className="text-xs text-muted-foreground/60">—</span>;
  }
  const { sitioId, carpetas } = ubicacion;
  const sitio = sitios.find((s) => s.value === sitioId)?.label ?? sitioId;

  return (
    <div className="flex min-w-0 items-start gap-1.5" title={ruta ?? undefined}>
      <Folder className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs break-words text-foreground">
          {carpetas.join(" › ") || "Carpeta principal"}
        </p>
        <p className="text-[11px] break-words text-muted-foreground">
          {sitio ?? "Fuera de los sitios"}
        </p>
      </div>
    </div>
  );
}
