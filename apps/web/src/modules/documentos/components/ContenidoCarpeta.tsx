import { type ComponentProps, type ReactNode, useMemo, useState } from "react";
import { FileText, FolderOpen, SearchX, Upload } from "lucide-react";
import { EmptyState, ErrorAlert, SearchInput } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ArchivosGrid } from "@/modules/documentos/components/ArchivosGrid";
import { FolderDocumentosTable } from "@/modules/documentos/components/FolderDocumentosTable";
import { SubcarpetasList } from "@/modules/documentos/components/SubcarpetasList";
import { VistaToggle } from "@/modules/documentos/components/VistaToggle";
import { FichaFilterToggle } from "@/modules/documentos/components/folder-documentos-table/FichaFilterToggle";
import { useFichaFilter } from "@/modules/documentos/hooks/folder-documentos-table/useFichaFilter";
import type { SubcarpetaItem } from "@/modules/documentos/types";
import { useDocumentosNavStore } from "@/store";

interface ContenidoCarpetaProps extends ComponentProps<
  typeof FolderDocumentosTable
> {
  subfolders: SubcarpetaItem[];
  isLoadingSubfolders: boolean;
  subfoldersError: string | null;
  onOpenFolder: (folder: SubcarpetaItem) => void;
  onUpload: () => void;
}

export function ContenidoCarpeta({
  subfolders,
  isLoadingSubfolders,
  subfoldersError,
  onOpenFolder,
  onUpload,
  items,
  ...tableProps
}: ContenidoCarpetaProps) {
  const { canModify = true, isLoading, errorMessage } = tableProps;
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const layout = useDocumentosNavStore((state) => state.layout);

  const folders = useMemo(
    () =>
      subfolders.filter((f) =>
        [f.folderName, f.description].some((v) => v?.toLowerCase().includes(q)),
      ),
    [subfolders, q],
  );
  const matches = useMemo(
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
  const ficha = useFichaFilter(matches);
  const files = ficha.filteredItems;

  if (isLoading || isLoadingSubfolders) {
    return (
      <div role="status" className="space-y-2 p-3">
        <span className="sr-only">Cargando la carpeta...</span>
        <Skeleton className="h-8 w-64 max-w-full" />
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-11 w-full" />
        ))}
      </div>
    );
  }

  const hasContent = subfolders.length > 0 || items.length > 0;
  const hasError = Boolean(errorMessage || subfoldersError);

  if (!hasContent && !hasError) {
    return (
      <div className="p-3 sm:p-4">
        <EmptyState
          icon={<FolderOpen />}
          title="Esta carpeta está vacía"
          description={
            canModify
              ? "Arrastra un archivo hasta aquí o súbelo desde tu equipo."
              : "Aún no contiene archivos ni subcarpetas."
          }
          action={
            canModify && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-xs"
                onClick={onUpload}
              >
                <Upload className="size-3.5" />
                Subir documento
              </Button>
            )
          }
        />
      </div>
    );
  }

  return (
    <>
      {hasContent && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 pb-1">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Buscar en esta carpeta..."
            className="sm:w-72"
          />
          <VistaToggle />
        </div>
      )}

      {(subfoldersError || errorMessage) && (
        <div className="space-y-2 p-3">
          {subfoldersError && <ErrorAlert message={subfoldersError} />}
          {errorMessage && <ErrorAlert message={errorMessage} />}
        </div>
      )}

      {folders.length > 0 && (
        <section>
          <SectionTitle title="Carpetas" count={folders.length} />
          <SubcarpetasList
            folders={folders}
            onOpen={onOpenFolder}
            layout={layout}
          />
        </section>
      )}

      {files.length > 0 && (
        <section
          className={cn(folders.length > 0 && "border-t border-border/70")}
        >
          <SectionTitle title="Archivos" count={files.length}>
            {ficha.canFilter ? (
              <FichaFilterToggle
                value={ficha.fichaFilter}
                conFicha={ficha.conFichaCount}
                sinFicha={ficha.sinFichaCount}
                onChange={ficha.setFichaFilter}
              />
            ) : (
              ficha.sinFichaCount > 0 && (
                <span className="text-xs text-amber-800 dark:text-amber-300">
                  Pendientes de catalogar
                </span>
              )
            )}
          </SectionTitle>
          {layout === "grid" ? (
            <ArchivosGrid
              {...tableProps}
              canModify={canModify}
              readOnlyReason={tableProps.readOnlyReason}
              items={files}
            />
          ) : (
            <FolderDocumentosTable {...tableProps} items={files} />
          )}
        </section>
      )}

      {!q && items.length === 0 && !hasError && (
        <section className="border-t border-border/70">
          <SectionTitle title="Archivos" count={0} />
          <div className="px-3 pb-3">
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/15 px-4 py-8 text-center">
              {canModify ? (
                <Upload className="size-5 text-muted-foreground/75" />
              ) : (
                <FileText className="size-5 text-muted-foreground/75" />
              )}
              <p className="text-xs text-muted-foreground">
                {canModify
                  ? "No hay archivos en esta carpeta. Arrastra uno hasta aquí o"
                  : "No hay archivos en esta carpeta."}
                {canModify && (
                  <button
                    type="button"
                    onClick={onUpload}
                    className="ml-1 font-medium text-primary underline-offset-4 hover:underline"
                  >
                    súbelo desde tu equipo
                  </button>
                )}
              </p>
            </div>
          </div>
        </section>
      )}

      {q && folders.length === 0 && files.length === 0 && (
        <div className="p-3 sm:p-4">
          <EmptyState
            icon={<SearchX />}
            title={`Sin coincidencias para «${query.trim()}»`}
            description="La búsqueda solo revisa esta carpeta, no sus subcarpetas."
            action={
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={() => setQuery("")}
              >
                Limpiar búsqueda
              </Button>
            }
          />
        </div>
      )}
    </>
  );
}

function SectionTitle({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 px-3 py-1.5">
      <h3 className="text-xs font-semibold text-foreground">
        {title}{" "}
        <span className="font-normal text-muted-foreground tabular-nums">
          {count}
        </span>
      </h3>
      {children}
    </div>
  );
}
