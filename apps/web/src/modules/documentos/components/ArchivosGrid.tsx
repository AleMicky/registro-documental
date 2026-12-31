import { ArchivoCard } from "@/modules/documentos/components/ArchivoCard";
import type { FolderItemActionHandlers } from "@/modules/documentos/components/folder-documentos-table/FolderItemActions";
import type { FolderDocumentItem } from "@/modules/documentos/types";

type ArchivosGridProps = FolderItemActionHandlers & {
  items: FolderDocumentItem[];
};

export function ArchivosGrid({ items, ...handlers }: ArchivosGridProps) {
  return (
    <ul
      aria-label="Archivos"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3 px-3 pb-3"
    >
      {items.map((item) => (
        <li key={item.alfrescoNodeId} className="min-w-0">
          <ArchivoCard item={item} {...handlers} />
        </li>
      ))}
    </ul>
  );
}
