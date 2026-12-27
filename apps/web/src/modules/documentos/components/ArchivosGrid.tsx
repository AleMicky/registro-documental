import { StatusBadge } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MiniaturaArchivo } from "@/modules/documentos/components/MiniaturaArchivo";
import {
  type FolderItemActionHandlers,
  FolderItemActions,
} from "@/modules/documentos/components/folder-documentos-table/FolderItemActions";
import {
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
} from "@/modules/documentos/constants";
import type { FolderDocumentItem } from "@/modules/documentos/types";
import { getFileTypeVisual } from "@/modules/documentos/utils/file.utils";

type ArchivosGridProps = FolderItemActionHandlers & {
  items: FolderDocumentItem[];
};
import { SyncPendienteAviso } from "@/modules/documentos/components/SyncPendienteAviso";

export function ArchivosGrid({ items, ...handlers }: ArchivosGridProps) {
  return (
    <ul
      aria-label="Archivos"
      className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3 p-3"
    >
      {items.map((item) => {
        const doc = item.documento;
        const title = doc ? doc.titulo : item.nombreArchivo;
        const visual = getFileTypeVisual(item.nombreArchivo, item.mimeType);
        const Icon = visual.icon;

        return (
          <li
            key={item.alfrescoNodeId}
            className="group min-w-0 overflow-hidden rounded-xl border border-border/80 bg-card transition-shadow hover:shadow-md"
          >
            <button
              type="button"
              onClick={() => handlers.onView(item)}
              aria-label={`Vista previa de ${title}`}
              className="flex h-36 w-full items-center overflow-hidden justify-center bg-muted/40 transition-colors group-hover:bg-muted/70"
            >
              <MiniaturaArchivo
                nodeId={item.alfrescoNodeId}
                mimeType={item.mimeType}
                version={item.versionLabel}
                fallback={
                  <span
                    className={cn(
                      "flex size-14 flex-col items-center justify-center gap-0.5 rounded-xl border",
                      visual.containerClass,
                    )}
                  >
                    <Icon className="size-6" />
                    <span className="text-[10px] font-semibold">
                      {visual.extLabel}
                    </span>
                  </span>
                }
              />
            </button>

            <div className="space-y-1.5 px-2.5 py-2">
              <p
                className="truncate text-[13px] font-medium text-foreground"
                title={title}
              >
                {title}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {[doc?.codigo, formatBytes(item.tamanoBytes)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {doc?.alfrescoSyncPendiente && (
                <SyncPendienteAviso documentoId={doc.id} />
              )}
              <div className="flex items-center justify-between gap-1">
                {doc ? (
                  <StatusBadge
                    value={doc.estado}
                    labels={DOCUMENTO_ESTADO_LABELS}
                    variants={DOCUMENTO_ESTADO_VARIANTS}
                  />
                ) : (
                  <Badge
                    variant="outline"
                    className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                  >
                    Sin ficha
                  </Badge>
                )}
                <FolderItemActions item={item} {...handlers} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
