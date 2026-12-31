import { ChevronRight, Folder } from "lucide-react";
import { formatDateTime, formatRelativeTime } from "@/lib/format";
import { ModificadoPor } from "@/modules/alfresco";
import { ZonaSoltarDocumento } from "@/modules/documentos/components/ZonaSoltarDocumento";
import type { Documento, SubcarpetaItem } from "@/modules/documentos/types";

interface SubcarpetasListProps {
  folders: SubcarpetaItem[];
  onOpen: (folder: SubcarpetaItem) => void;
  layout: "list" | "grid";
  onDropDocumento?: (folder: SubcarpetaItem, documento: Documento) => void;
}

/** Lo que la tarjeta recorta o abrevia, completo en el tooltip. */
const detalleDe = (folder: SubcarpetaItem) =>
  [
    folder.folderName,
    folder.description,
    folder.modifiedAt &&
      `Modificado el ${formatDateTime(folder.modifiedAt)}${
        folder.modifiedBy ? ` por ${folder.modifiedBy}` : ""
      }`,
  ]
    .filter(Boolean)
    .join("\n");

export function SubcarpetasList({
  folders,
  onOpen,
  layout,
  onDropDocumento,
}: SubcarpetasListProps) {
  if (folders.length === 0) return null;

  const soltarEn = (folder: SubcarpetaItem) =>
    onDropDocumento &&
    ((documento: Documento) => onDropDocumento(folder, documento));

  if (layout === "grid") {
    return (
      <ul
        aria-label="Subcarpetas"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3 px-3 pb-3"
      >
        {folders.map((folder) => (
          <li key={folder.folderId} className="min-w-0">
            <ZonaSoltarDocumento
              onDropDocumento={soltarEn(folder)}
              className="h-full rounded-xl"
            >
              <button
                type="button"
                onClick={() => onOpen(folder)}
                title={detalleDe(folder)}
                className="group flex h-full w-full min-w-0 items-center gap-3 rounded-xl border border-border/80 bg-card p-3 text-left transition-[background-color,border-color,box-shadow] hover:border-amber-500/50 hover:bg-amber-500/5 hover:shadow-sm"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 transition-colors group-hover:bg-amber-500/20">
                  <Folder className="size-5 fill-amber-500/25 text-amber-500" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {folder.folderName}
                  </span>
                  {folder.description && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {folder.description}
                    </span>
                  )}
                  {folder.modifiedAt && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {formatRelativeTime(folder.modifiedAt)}
                    </span>
                  )}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
              </button>
            </ZonaSoltarDocumento>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul
      aria-label="Subcarpetas"
      className="divide-y divide-border/60"
    >
      {folders.map((folder) => (
        <li key={folder.folderId}>
          <ZonaSoltarDocumento
            onDropDocumento={soltarEn(folder)}
            className="ring-inset"
          >
            <button
              type="button"
              onClick={() => onOpen(folder)}
              className="group flex w-full min-w-0 items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/45"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-amber-500/10">
                <Folder className="size-3.5 text-amber-500" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-foreground">
                  {folder.folderName}
                </span>
                {folder.description && (
                  <span className="line-clamp-2 text-xs break-words text-muted-foreground">
                    {folder.description}
                  </span>
                )}
                <span className="md:hidden">
                  <ModificadoPor
                    fecha={folder.modifiedAt}
                    usuario={folder.modifiedBy}
                  />
                </span>
              </span>
              <span className="hidden shrink-0 text-right md:block">
                <ModificadoPor
                  fecha={folder.modifiedAt}
                  usuario={folder.modifiedBy}
                />
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5" />
            </button>
          </ZonaSoltarDocumento>
        </li>
      ))}
    </ul>
  );
}
