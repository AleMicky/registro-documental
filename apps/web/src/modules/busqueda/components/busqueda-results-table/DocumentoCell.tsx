import { Badge } from "@/components/ui/badge";
import { formatBytes, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SearchDocumentItem, SegmentoTexto } from "@/modules/documentos";
import { getFileTypeVisual } from "@/modules/documentos/utils/file.utils";
import { coincide, resaltar } from "../../utils/resaltar";
import { TextoResaltado } from "../TextoResaltado";

interface DocumentoCellProps {
  item: SearchDocumentItem;
  /** Lo buscado, para marcarlo en el título y el código. */
  terminos: string[];
  /** Parte del contenido donde aparece; sin definir mientras carga. */
  fragmento?: SegmentoTexto[];
}

/** Qué documento es y por qué salió en la búsqueda. */
export function DocumentoCell({
  item,
  terminos,
  fragmento,
}: DocumentoCellProps) {
  const doc = item.documento;
  const titulo = doc?.titulo ?? item.nombreArchivo;
  const { icon: Icono, extLabel, containerClass } = getFileTypeVisual(
    item.nombreArchivo,
    item.mimeType,
  );
  const visibles = [titulo, doc?.codigo ?? "", item.nombreArchivo].join("\n");
  // El motivo no se ve en la fila: está en otro dato de la ficha.
  const soloEnFicha =
    item.source === "metadata" &&
    terminos.length > 0 &&
    !coincide(visibles, terminos);

  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <span
        className={cn(
          "mt-0.5 flex size-8 shrink-0 flex-col items-center justify-center rounded-md border",
          containerClass,
        )}
        title={extLabel}
      >
        <Icono className="size-3.5" />
        <span className="max-w-full truncate px-0.5 text-[8px] leading-tight font-semibold">
          {extLabel}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-1.5">
          <span
            className="line-clamp-2 min-w-0 text-[13px] leading-snug font-medium break-words text-foreground"
            title={titulo}
          >
            <TextoResaltado segmentos={resaltar(titulo, terminos)} />
          </span>
          <Badge
            variant="outline"
            className="h-4 shrink-0 px-1 font-mono text-[11px] text-muted-foreground"
          >
            v{item.versionLabel}
          </Badge>
        </div>

        {fragmento && (
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed break-words text-muted-foreground">
            <TextoResaltado segmentos={fragmento} />
          </p>
        )}
        {soloEnFicha && (
          <p className="mt-0.5 text-xs text-muted-foreground italic">
            Coincide en los datos de la ficha
          </p>
        )}

        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          {doc?.codigo && (
            <span className="font-mono text-foreground/80">
              <TextoResaltado segmentos={resaltar(doc.codigo, terminos)} />
            </span>
          )}
          {doc && !item.nombreArchivo.startsWith(`${doc.codigo}.`) && (
            <span className="max-w-[220px] truncate" title={item.nombreArchivo}>
              <TextoResaltado
                segmentos={resaltar(item.nombreArchivo, terminos)}
              />
            </span>
          )}
          <span className="tabular-nums">{formatBytes(item.tamanoBytes)}</span>
          {item.modifiedAt && (
            <span className="tabular-nums" title="Última modificación">
              {formatDate(item.modifiedAt)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
