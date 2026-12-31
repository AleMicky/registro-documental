import type { ComponentProps, ReactNode } from "react";
import { FolderOpen, SearchX, Upload } from "lucide-react";
import { EmptyState, ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ArchivosGrid } from "@/modules/documentos/components/ArchivosGrid";
import { FolderDocumentosTable } from "@/modules/documentos/components/FolderDocumentosTable";
import { SubcarpetasList } from "@/modules/documentos/components/SubcarpetasList";
import { ContenidoCarpetaToolbar } from "@/modules/documentos/components/contenido-carpeta/ContenidoCarpetaToolbar";
import { SinArchivosAviso } from "@/modules/documentos/components/contenido-carpeta/SinArchivosAviso";
import { FichaFilterToggle } from "@/modules/documentos/components/folder-documentos-table/FichaFilterToggle";
import { useContenidoCarpeta } from "@/modules/documentos/hooks/folder-documentos-table/useContenidoCarpeta";
import type { Documento, SubcarpetaItem } from "@/modules/documentos/types";

interface ContenidoCarpetaProps extends ComponentProps<
  typeof FolderDocumentosTable
> {
  subfolders: SubcarpetaItem[];
  isLoadingSubfolders: boolean;
  subfoldersError: string | null;
  onOpenFolder: (folder: SubcarpetaItem) => void;
  onUpload: () => void;
  onDropDocumento: (folder: SubcarpetaItem, documento: Documento) => void;
}

export function ContenidoCarpeta({
  subfolders,
  isLoadingSubfolders,
  subfoldersError,
  onOpenFolder,
  onUpload,
  onDropDocumento,
  items,
  ...tableProps
}: ContenidoCarpetaProps) {
  const { canModify = true, isLoading, errorMessage } = tableProps;
  const contenido = useContenidoCarpeta(subfolders, items);
  const { query, layout, folders, files, ficha, filtrando } = contenido;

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
              ? "Arrastra archivos hasta aquí o sube uno desde tu equipo."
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
      {hasContent && <ContenidoCarpetaToolbar contenido={contenido} />}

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
            onDropDocumento={canModify ? onDropDocumento : undefined}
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

      {!filtrando && items.length === 0 && !hasError && (
        <section className="border-t border-border/70">
          <SectionTitle title="Archivos" count={0} />
          <SinArchivosAviso canModify={canModify} onUpload={onUpload} />
        </section>
      )}

      {filtrando && folders.length === 0 && files.length === 0 && (
        <div className="p-3 sm:p-4">
          <EmptyState
            icon={<SearchX />}
            title={
              query.trim()
                ? `Sin coincidencias para «${query.trim()}»`
                : "Ningún archivo coincide con los filtros"
            }
            description="La búsqueda solo revisa esta carpeta, no sus subcarpetas."
            action={
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={contenido.limpiar}
              >
                Limpiar filtros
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
