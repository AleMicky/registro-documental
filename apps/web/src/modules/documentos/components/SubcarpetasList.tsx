import { ChevronRight, Folder } from "lucide-react";
import { ModificadoPor } from "@/modules/alfresco";
import type { SubcarpetaItem } from "@/modules/documentos/types";

interface SubcarpetasListProps {
  folders: SubcarpetaItem[];
  onOpen: (folder: SubcarpetaItem) => void;
  layout: "list" | "grid";
}

export function SubcarpetasList({
  folders,
  onOpen,
  layout,
}: SubcarpetasListProps) {
  if (folders.length === 0) return null;

  if (layout === "grid") {
    return (
      <ul
        aria-label="Subcarpetas"
        className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3 px-3 pb-3"
      >
        {folders.map((folder) => (
          <li key={folder.folderId} className="min-w-0">
            <button
              type="button"
              onClick={() => onOpen(folder)}
              title={folder.description ?? folder.folderName}
              className="flex w-full min-w-0 items-center gap-2.5 rounded-xl border border-border/80 bg-card px-3 py-2.5 text-left transition-[background-color,box-shadow] hover:bg-muted/40 hover:shadow-sm"
            >
              <Folder className="size-5 shrink-0 fill-amber-500/25 text-amber-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-foreground">
                  {folder.folderName}
                </span>
                {folder.description && (
                  <span className="line-clamp-2 text-xs break-words text-muted-foreground">
                    {folder.description}
                  </span>
                )}
                <ModificadoPor
                  fecha={folder.modifiedAt}
                  usuario={folder.modifiedBy}
                />
              </span>
            </button>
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
            <span className="hidden max-w-64 shrink-0 text-right md:block">
              <ModificadoPor
                fecha={folder.modifiedAt}
                usuario={folder.modifiedBy}
              />
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}
