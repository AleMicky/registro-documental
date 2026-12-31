import { useState } from "react";
import { ChevronDown, FolderTree } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { textoDeNodo, useAlfrescoSubfolders } from "@/modules/alfresco";
import { CarpetaSeleccionadaCard } from "@/modules/documentos/components/CarpetaSeleccionadaCard";
import { ContenidoCarpeta } from "@/modules/documentos/components/ContenidoCarpeta";
import { FolderDropZone } from "@/modules/documentos/components/FolderDropZone";
import { MisEspaciosTree } from "@/modules/documentos/components/MisEspaciosTree";
import type { DocumentosViewProps } from "@/modules/documentos/components/documentos-page/DocumentosPage.types";
import { useSoltarArchivos } from "@/modules/documentos/hooks/documentos-page/useSoltarArchivos";
import type { SelectedSpaceFolder } from "@/modules/documentos/types";
import { toChildFolder } from "@/modules/documentos/utils/folder-navigation.utils";

/** Árbol de sitios y contenido de la carpeta abierta. */
export function DocumentosEspaciosView({
  state,
  actions,
}: DocumentosViewProps) {
  const { selectedFolder, folderPermissionsQuery, folderDocsQuery } = state;
  const { canModifyFolder } = actions;
  // En pantallas pequeñas el árbol se pliega para dejar a la vista la carpeta.
  const [treeOpen, setTreeOpen] = useState(false);
  const showTree = treeOpen || (!selectedFolder && !state.isOpeningLink);
  const soltarArchivos = useSoltarArchivos(
    selectedFolder,
    state.handleNavigateNew,
  );
  const subfoldersQuery = useAlfrescoSubfolders(
    selectedFolder?.folderId ?? null,
    true,
  );
  const subfolders = (subfoldersQuery.data?.items ?? []).map((folder) => ({
    folderId: folder.id,
    folderName: folder.name,
    description: textoDeNodo(folder, "cm:description"),
    modifiedAt: folder.modifiedAt,
    modifiedBy: folder.modifiedByUser?.displayName,
  }));
  const openFolder = (folder: SelectedSpaceFolder) => {
    state.setActionError(null);
    state.openFolder(folder);
    setTreeOpen(false);
  };

  return (
    <div className="grid min-h-[calc(100vh-11rem)] grid-rows-[auto_1fr] overflow-clip rounded-xl border border-border/80 bg-card lg:grid-cols-[264px_minmax(0,1fr)] lg:grid-rows-1">
      <aside
        aria-label="Mis espacios"
        className="min-w-0 border-b border-border/70 bg-muted/25 lg:border-r lg:border-b-0"
      >
        {selectedFolder && (
          <button
            type="button"
            aria-expanded={showTree}
            onClick={() => setTreeOpen((open) => !open)}
            className="flex h-10 w-full items-center gap-2 px-3 text-left text-xs font-medium text-foreground lg:hidden"
          >
            <FolderTree className="size-4 text-muted-foreground" />
            Explorar mis espacios
            <ChevronDown
              className={cn(
                "ml-auto size-4 text-muted-foreground transition-transform",
                showTree && "rotate-180",
              )}
            />
          </button>
        )}
        <div
          className={cn(
            "lg:sticky lg:top-14 lg:block [&_[data-slot=card]]:border-0",
            !showTree && "hidden",
          )}
        >
          <MisEspaciosTree
            selectedFolderId={selectedFolder?.folderId ?? null}
            pathIds={
              selectedFolder
                ? [
                    selectedFolder.rootFolderId ?? "",
                    ...(selectedFolder.ancestors ?? []).map((a) => a.folderId),
                    selectedFolder.folderId,
                  ]
                : []
            }
            onSelectFolder={openFolder}
            onDropDocumento={actions.handleDropDocumento}
          />
        </div>
      </aside>

      <div className="min-w-0">
        {state.isOpeningLink ? (
          <div role="status" className="space-y-2 p-3">
            <span className="sr-only">Abriendo la carpeta del enlace...</span>
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <FolderDropZone
            enabled={Boolean(selectedFolder) && canModifyFolder}
            folderName={selectedFolder?.folderName ?? ""}
            onDropFiles={soltarArchivos}
          >
            <CarpetaSeleccionadaCard
              selectedFolder={selectedFolder}
              permissions={folderPermissionsQuery.data}
              isCheckingPermissions={folderPermissionsQuery.isFetching}
              permissionsError={
                folderPermissionsQuery.isError
                  ? getApiErrorMessage(folderPermissionsQuery.error)
                  : null
              }
              isRefreshingFolder={
                folderDocsQuery.isFetching ||
                folderPermissionsQuery.isFetching ||
                subfoldersQuery.isFetching
              }
              onRefreshFolder={() => {
                void folderDocsQuery.refetch();
                void folderPermissionsQuery.refetch();
                void subfoldersQuery.refetch();
              }}
              onNavigate={openFolder}
              onUploadClick={() => {
                if (selectedFolder) state.handleNavigateNew(selectedFolder);
              }}
              onSwitchToAll={() => state.handleViewModeChange("todos")}
            />

            {selectedFolder && (
              <ContenidoCarpeta
                key={selectedFolder.folderId}
                subfolders={subfolders}
                isLoadingSubfolders={subfoldersQuery.isLoading}
                onDropDocumento={({ folderId, folderName }, documento) =>
                  actions.handleDropDocumento(
                    toChildFolder(selectedFolder, { folderId, folderName }),
                    documento,
                  )
                }
                onUpload={() => state.handleNavigateNew(selectedFolder)}
                subfoldersError={
                  subfoldersQuery.isError
                    ? getApiErrorMessage(subfoldersQuery.error)
                    : null
                }
                onOpenFolder={({ folderId, folderName }) =>
                  openFolder(
                    toChildFolder(selectedFolder, { folderId, folderName }),
                  )
                }
                items={folderDocsQuery.data?.items ?? []}
                isLoading={folderDocsQuery.isLoading}
                errorMessage={
                  folderDocsQuery.isError
                    ? getApiErrorMessage(folderDocsQuery.error)
                    : null
                }
                canModify={canModifyFolder}
                readOnlyReason={actions.folderReadOnlyReason}
                downloadingId={state.downloadingId}
                isDeleting={state.deleteMutation.isPending}
                onView={actions.handleViewNode}
                onDownload={state.handleDownload}
                onBatchDownload={actions.handleBatchDownload}
                onEditFicha={state.handleNavigateEdit}
                onCatalogar={state.handleNavigateCatalog}
                onMove={actions.handleOpenMove}
                onUploadVersion={actions.handleOpenVersion}
                onViewVersions={state.setHistoryTarget}
                onDelete={actions.handleOpenDelete}
              />
            )}
          </FolderDropZone>
        )}
      </div>
    </div>
  );
}
