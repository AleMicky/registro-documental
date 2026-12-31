import { Eye } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { formatBytes, formatDateTime, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EstadoDocumentoBadge } from "@/modules/documentos/components/EstadoDocumentoBadge";
import { MiniaturaArchivo } from "@/modules/documentos/components/MiniaturaArchivo";
import { SinFichaBadge } from "@/modules/documentos/components/SinFichaBadge";
import { SyncPendienteAviso } from "@/modules/documentos/components/SyncPendienteAviso";
import {
  type FolderItemActionHandlers,
  FolderItemActions,
} from "@/modules/documentos/components/folder-documentos-table/FolderItemActions";
import type { FolderDocumentItem } from "@/modules/documentos/types";
import { arrastrarDocumento } from "@/modules/documentos/utils/arrastre-documento";
import { getFileTypeVisual } from "@/modules/documentos/utils/file.utils";

interface ArchivoCardProps {
  item: FolderDocumentItem;
  onView: (item: FolderDocumentItem) => void;
  /** Sin acciones la tarjeta es de solo consulta. */
  acciones?: Omit<FolderItemActionHandlers, "onView">;
  selected?: boolean;
  onToggleSelected?: (documentoId: string) => void;
}

/** Tarjeta de un archivo: miniatura, datos esenciales y acciones. */
export function ArchivoCard({
  item,
  onView,
  acciones,
  selected = false,
  onToggleSelected,
}: ArchivoCardProps) {
  const doc = item.documento;
  const title = doc?.titulo ?? item.nombreArchivo;
  const visual = getFileTypeVisual(item.nombreArchivo, item.mimeType);
  const Icon = visual.icon;

  return (
    <article
      {...arrastrarDocumento(doc, acciones?.canModify ?? false)}
      className={cn(
        "group relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] hover:shadow-md",
        selected
          ? "border-primary/60 bg-primary/5"
          : "border-border/80 hover:border-primary/30",
      )}
    >
      {doc && onToggleSelected && (
        <label className="absolute top-1 right-1 z-1 flex size-8 cursor-pointer items-center justify-center">
          <Checkbox
            checked={selected}
            onCheckedChange={() => onToggleSelected(doc.id)}
            aria-label={`Seleccionar ${title}`}
            className="bg-card"
          />
        </label>
      )}
      <button
        type="button"
        onClick={() => onView(item)}
        aria-label={`Vista previa de ${title}`}
        className="relative flex h-36 w-full shrink-0 items-center justify-center overflow-hidden border-b border-border/70 bg-muted/40"
      >
        <MiniaturaArchivo
          nodeId={item.alfrescoNodeId}
          mimeType={item.mimeType}
          version={item.versionLabel}
          etiqueta={
            <span className="absolute top-2 left-2 rounded-md bg-card/90 shadow-2xs">
              <span
                className={cn(
                  "block rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                  visual.containerClass,
                )}
              >
                {visual.extLabel}
              </span>
            </span>
          }
          fallback={
            <span
              className={cn(
                "flex size-16 flex-col items-center justify-center gap-0.5 rounded-xl border",
                visual.containerClass,
              )}
            >
              <Icon className="size-7" />
              <span className="text-[10px] font-semibold">
                {visual.extLabel}
              </span>
            </span>
          }
        />
        <span className="absolute inset-0 flex items-center justify-center bg-foreground/10 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-background/40">
          <span className="flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-md">
            <Eye className="size-3.5" />
            Vista previa
          </span>
        </span>
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
        <p
          className="line-clamp-2 text-[13px] leading-snug font-medium break-words text-foreground"
          title={
            title === item.nombreArchivo
              ? title
              : `${title}\n${item.nombreArchivo}`
          }
        >
          {title}
        </p>
        {doc?.codigo && (
          <p
            className="truncate font-mono text-[11px] text-muted-foreground"
            title={doc.codigo}
          >
            {doc.codigo}
          </p>
        )}
        <p
          className="truncate text-[11px] text-muted-foreground tabular-nums"
          title={
            item.modifiedAt
              ? `Modificado el ${formatDateTime(item.modifiedAt)}${
                  item.modifiedBy ? ` por ${item.modifiedBy}` : ""
                }`
              : undefined
          }
        >
          {[
            `v${item.versionLabel}`,
            formatBytes(item.tamanoBytes),
            item.modifiedAt && formatRelativeTime(item.modifiedAt),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {doc?.alfrescoSyncPendiente && (
          <div>
            <SyncPendienteAviso documentoId={doc.id} />
          </div>
        )}
      </div>

      <div className="flex min-h-11 items-center justify-between gap-2 border-t border-border/60 py-1.5 pr-1.5 pl-3">
        {doc ? <EstadoDocumentoBadge estado={doc.estado} /> : <SinFichaBadge />}
        {/* La miniatura ya abre la vista previa. */}
        {acciones && (
          <FolderItemActions
            item={item}
            {...acciones}
            onView={onView}
            hidePreview
          />
        )}
      </div>
    </article>
  );
}
