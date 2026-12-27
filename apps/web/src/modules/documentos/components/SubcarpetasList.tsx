import { ChevronRight, Folder } from "lucide-react";
import type { SpaceFolderCrumb } from "@/modules/documentos/types";

interface SubcarpetasListProps {
  folders: SpaceFolderCrumb[];
  onOpen: (folder: SpaceFolderCrumb) => void;
}

export function SubcarpetasList({ folders, onOpen }: SubcarpetasListProps) {
  if (folders.length === 0) return null;

  return (
    <ul
      aria-label="Subcarpetas"
      className="divide-y divide-border/60 border-b border-border/70"
    >
      {folders.map((folder) => (
        <li key={folder.folderId}>
          <button
            type="button"
            onClick={() => onOpen(folder)}
            className="flex w-full min-w-0 items-center gap-3 px-3 py-1.5 text-left transition-colors hover:bg-muted/45"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-amber-500/10">
              <Folder className="size-3.5 text-amber-500" />
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">
              {folder.folderName}
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
          </button>
        </li>
      ))}
    </ul>
  );
}
