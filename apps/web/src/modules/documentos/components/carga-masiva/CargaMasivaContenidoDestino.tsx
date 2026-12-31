import { useState } from "react";
import { ErrorAlert } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { useContenidoCarpeta } from "../../hooks/folder-documentos-table/useContenidoCarpeta";
import { useFolderDocumentosQuery } from "../../hooks/useDocumentosOperaciones";
import { useSubcarpetas } from "../../hooks/useSubcarpetas";
import type { FolderDocumentItem, SelectedSpaceFolder } from "../../types";
import { toChildFolder } from "../../utils/folder-navigation.utils";
import { ArchivoCard } from "../ArchivoCard";
import { ContenidoCarpetaToolbar } from "../contenido-carpeta/ContenidoCarpetaToolbar";
import {
  DocumentoPreviewDialog,
  type PreviewDocumentTarget,
} from "../DocumentoPreviewDialog";
import { SubcarpetasList } from "../SubcarpetasList";
import { ArchivoExistente } from "./ArchivoExistente";

const SIN_ARCHIVOS: FolderDocumentItem[] = [];

interface Props {
  folder: SelectedSpaceFolder;
  /** Entrar en una subcarpeta la convierte en el destino. */
  onOpenFolder: (folder: SelectedSpaceFolder) => void;
}

/** Contenido de la carpeta destino, para no volver a subir lo que ya está. */
export function CargaMasivaContenidoDestino({ folder, onOpenFolder }: Props) {
  const [vista, setVista] = useState<PreviewDocumentTarget | null>(null);
  const docsQuery = useFolderDocumentosQuery(folder.folderId, folder.siteId);
  const { subfolders, subfoldersQuery } = useSubcarpetas(folder.folderId);
  const items = docsQuery.data?.items ?? SIN_ARCHIVOS;
  const contenido = useContenidoCarpeta(subfolders, items);
  const { folders, files, layout } = contenido;

  const cargando = docsQuery.isPending || subfoldersQuery.isPending;
  const errores = [subfoldersQuery.error, docsQuery.error].filter(
    (error) => error !== null,
  );
  const hayContenido = subfolders.length > 0 || items.length > 0;

  const ver = (item: FolderDocumentItem) =>
    setVista({
      nodeId: item.alfrescoNodeId,
      fileName: item.nombreArchivo,
      title: item.documento?.titulo,
      mimeType: item.mimeType,
    });

  return (
    <section
      aria-label="Contenido de la carpeta"
      // El panel anuncia sus cambios; la lista completa sería demasiado.
      aria-live="off"
      className="min-w-0 space-y-2.5 border-t border-border/70 pt-5"
    >
      <div>
        <h3 className="text-sm font-semibold">Contenido de la carpeta</h3>
        <p className="text-xs text-muted-foreground">
          Revisa lo que ya está para no volver a subirlo. Si entras en una
          carpeta, pasará a ser el destino.
        </p>
      </div>

      {docsQuery.data?.truncado && (
        <p className="text-xs text-amber-800 dark:text-amber-300">
          La carpeta tiene más archivos: aquí se muestran y se buscan solo{" "}
          {items.length}.
        </p>
      )}
      {errores.map((error, index) => (
        <ErrorAlert key={index} message={getApiErrorMessage(error)} />
      ))}

      {cargando ? (
        <div role="status" className="space-y-2">
          <span className="sr-only">Cargando la carpeta...</span>
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      ) : hayContenido ? (
        <div className="min-w-0 overflow-hidden rounded-lg border border-border/80">
          <ContenidoCarpetaToolbar contenido={contenido} />
          <div className="max-h-[32rem] overflow-y-auto">
            {folders.length > 0 && (
              <>
                <Titulo texto="Carpetas" total={folders.length} />
                <SubcarpetasList
                  folders={folders}
                  layout={layout}
                  onOpen={({ folderId, folderName }) =>
                    onOpenFolder(
                      toChildFolder(folder, { folderId, folderName }),
                    )
                  }
                />
              </>
            )}
            {files.length > 0 && (
              <>
                <Titulo texto="Archivos" total={files.length} />
                {layout === "grid" ? (
                  <ul
                    aria-label="Archivos"
                    className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3 px-3 pb-3"
                  >
                    {files.map((item) => (
                      <li key={item.alfrescoNodeId} className="min-w-0">
                        <ArchivoCard item={item} onView={ver} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul
                    aria-label="Archivos"
                    className="divide-y divide-border/60"
                  >
                    {files.map((item) => (
                      <ArchivoExistente
                        key={item.alfrescoNodeId}
                        item={item}
                        onVer={() => ver(item)}
                      />
                    ))}
                  </ul>
                )}
              </>
            )}
            {folders.length === 0 && files.length === 0 && (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                Nada coincide con la búsqueda o los filtros.
              </p>
            )}
          </div>
        </div>
      ) : (
        errores.length === 0 && (
          <p className="rounded-lg border border-dashed border-border/80 px-4 py-6 text-center text-xs text-muted-foreground">
            No hay carpetas ni archivos visibles aquí.
          </p>
        )
      )}

      <DocumentoPreviewDialog target={vista} onClose={() => setVista(null)} />
    </section>
  );
}

function Titulo({ texto, total }: { texto: string; total: number }) {
  return (
    <h4 className="px-3 py-2 text-xs font-semibold">
      {texto}{" "}
      <span className="font-normal text-muted-foreground tabular-nums">
        {total}
      </span>
    </h4>
  );
}
