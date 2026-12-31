import { useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ArchivoCard } from "@/modules/documentos/components/ArchivoCard";
import type { FolderItemActionHandlers } from "@/modules/documentos/components/folder-documentos-table/FolderItemActions";
import type { Documento, FolderDocumentItem } from "@/modules/documentos/types";

type ArchivosGridProps = FolderItemActionHandlers & {
  items: FolderDocumentItem[];
  onBatchDownload: (documentos: Documento[]) => void;
};

export function ArchivosGrid({
  items,
  onBatchDownload,
  onView,
  ...acciones
}: ArchivosGridProps) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    new Set(),
  );
  // La descarga en lote necesita la ficha: sin ella no se puede seleccionar.
  const documentos = items.flatMap((item) => item.documento ?? []);
  const selected = documentos.filter((doc) => selectedIds.has(doc.id));

  const toggle = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <>
      {selected.length > 0 && (
        <div className="mx-3 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span
              aria-live="polite"
              className="font-medium text-foreground tabular-nums"
            >
              {selected.length} seleccionado{selected.length === 1 ? "" : "s"}
            </span>
            {selected.length < documentos.length && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() =>
                  setSelectedIds(new Set(documentos.map((doc) => doc.id)))
                }
              >
                Seleccionar todos ({documentos.length})
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setSelectedIds(new Set())}
            >
              <X className="size-3" />
              Limpiar
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 gap-1 px-2 text-xs"
            onClick={() => {
              onBatchDownload(selected);
              setSelectedIds(new Set());
            }}
          >
            <Download className="size-3" />
            Descargar ({selected.length})
          </Button>
        </div>
      )}

      <ul
        aria-label="Archivos"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3 px-3 pb-3"
      >
        {items.map((item) => (
          <li key={item.alfrescoNodeId} className="min-w-0">
            <ArchivoCard
              item={item}
              onView={onView}
              acciones={acciones}
              selected={
                item.documento ? selectedIds.has(item.documento.id) : false
              }
              onToggleSelected={toggle}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
