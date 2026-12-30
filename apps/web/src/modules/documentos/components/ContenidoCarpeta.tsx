import { type ComponentProps, useMemo, useState } from "react";
import { ErrorAlert, SearchInput } from "@/components/common";
import { ArchivosGrid } from "@/modules/documentos/components/ArchivosGrid";
import { FolderDocumentosTable } from "@/modules/documentos/components/FolderDocumentosTable";
import { VistaToggle } from "@/modules/documentos/components/VistaToggle";
import { SubcarpetasList } from "@/modules/documentos/components/SubcarpetasList";
import type { SubcarpetaItem } from "@/modules/documentos/types";
import { useDocumentosNavStore } from "@/store";

interface ContenidoCarpetaProps extends ComponentProps<
  typeof FolderDocumentosTable
> {
  subfolders: SubcarpetaItem[];
  subfoldersError: string | null;
  onOpenFolder: (folder: SubcarpetaItem) => void;
}

export function ContenidoCarpeta({
  subfolders,
  subfoldersError,
  onOpenFolder,
  items,
  ...tableProps
}: ContenidoCarpetaProps) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const layout = useDocumentosNavStore((state) => state.layout);

  const folders = useMemo(
    () =>
      subfolders.filter((f) =>
        [f.folderName, f.description].some((v) =>
          v?.toLowerCase().includes(q),
        ),
      ),
    [subfolders, q],
  );
  const files = useMemo(
    () =>
      q
        ? items.filter((item) =>
            [
              item.nombreArchivo,
              item.documento?.titulo,
              item.documento?.codigo,
            ].some((value) => value?.toLowerCase().includes(q)),
          )
        : items,
    [items, q],
  );

  const hasContent = subfolders.length > 0 || items.length > 0;
  const noMatches = Boolean(q) && folders.length === 0 && files.length === 0;
  const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const summary = [
    folders.length > 0 && count(folders.length, "carpeta"),
    files.length > 0 && count(files.length, "archivo"),
  ]
    .filter(Boolean)
    .join(" · ");
  // La cuadrícula solo sustituye a la tabla cuando hay archivos que pintar.
  const showGrid =
    layout === "grid" && files.length > 0 && !tableProps.isLoading;
  // Sin archivos que mostrar, la tabla solo aporta en carpetas vacías o con error.
  const showTable =
    files.length > 0 ||
    Boolean(tableProps.errorMessage) ||
    (!q && subfolders.length === 0);

  return (
    <>
      {hasContent && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3 py-1.5">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Buscar en esta carpeta..."
            className="sm:w-64 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2"
          />
          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs text-muted-foreground tabular-nums">
              {summary}
            </span>
            <VistaToggle />
          </div>
        </div>
      )}

      {subfoldersError && (
        <div className="p-3">
          <ErrorAlert message={subfoldersError} />
        </div>
      )}

      <SubcarpetasList
        folders={folders}
        onOpen={onOpenFolder}
        layout={layout}
      />

      {noMatches && (
        <p className="px-3 py-8 text-center text-xs text-muted-foreground">
          Sin coincidencias para «{query}».
        </p>
      )}

      {showGrid ? (
        <ArchivosGrid
          {...tableProps}
          canModify={tableProps.canModify ?? true}
          readOnlyReason={tableProps.readOnlyReason}
          items={files}
        />
      ) : (
        showTable && <FolderDocumentosTable {...tableProps} items={files} />
      )}
    </>
  );
}
