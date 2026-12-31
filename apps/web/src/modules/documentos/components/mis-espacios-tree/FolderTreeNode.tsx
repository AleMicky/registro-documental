import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ZonaSoltarDocumento } from "@/modules/documentos/components/ZonaSoltarDocumento";
import { useNodeExpansion } from "@/modules/documentos/components/mis-espacios-tree/useNodeExpansion";
import {
  type AlfrescoUserSite,
  textoDeNodo,
  useAlfrescoSubfolders,
} from "@/modules/alfresco";
import type { SelectedSpaceFolder } from "@/modules/documentos/types";
import { type FolderNodeProps } from "@/modules/documentos/components/mis-espacios-tree/MisEspaciosTree.shared";

export function FolderTreeNode({
  folderId,
  folderName,
  description,
  site,
  parentPath,
  ancestors,
  rootFolderId,
  depth,
  selectedFolderId,
  pathIds,
  onSelectFolder,
  onDropDocumento,
}: FolderNodeProps) {
  const { expanded, toggle } = useNodeExpansion(
    pathIds.includes(folderId),
    selectedFolderId,
  );
  const subfoldersQuery = useAlfrescoSubfolders(folderId, expanded);
  const isSelected = selectedFolderId === folderId;
  const displayPath = `${parentPath} / ${folderName}`;

  const folder: SelectedSpaceFolder = {
    folderId,
    folderName,
    siteId: site.id,
    siteTitle: site.title,
    siteRole: site.role,
    displayPath,
    rootFolderId,
    ancestors,
  };

  const subfolders = subfoldersQuery.data?.items ?? [];
  // Solo se sabe tras consultarla; hasta entonces conserva la flecha.
  const isEmpty = subfoldersQuery.isSuccess && subfolders.length === 0;

  return (
    <div>
      <ZonaSoltarDocumento
        onDropDocumento={
          onDropDocumento
            ? (documento) => onDropDocumento(folder, documento)
            : undefined
        }
        onHover={expanded || isEmpty ? undefined : toggle}
        className={cn(
          "relative flex items-center gap-1 rounded-md py-1 pr-1.5 text-[13px] transition-colors",
          isSelected
            ? "z-1 bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] font-medium text-primary before:absolute before:inset-y-1 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
            : "text-foreground/90 hover:bg-muted/70",
        )}
      >
        <span
          aria-hidden
          className="shrink-0"
          style={{ width: `${depth * 12 + 2}px` }}
        />
        {isEmpty ? (
          <span aria-hidden className="size-4.5 shrink-0" />
        ) : (
          <button
            type="button"
            className="flex size-4.5 shrink-0 items-center justify-center rounded hover:bg-muted"
            aria-expanded={expanded}
            aria-label={`${expanded ? "Contraer" : "Expandir"} ${folderName}`}
            onClick={(e) => {
              e.stopPropagation();
              toggle();
            }}
          >
            {expanded ? (
              subfoldersQuery.isLoading ? (
                <Loader2 className="size-3 animate-spin text-muted-foreground" />
              ) : (
                <ChevronDown className="size-3 text-muted-foreground" />
              )
            ) : (
              <ChevronRight className="size-3 text-muted-foreground" />
            )}
          </button>
        )}

        <button
          type="button"
          aria-current={isSelected ? "location" : undefined}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          onClick={() => onSelectFolder(folder)}
        >
          {isSelected || expanded ? (
            <FolderOpen className="size-4 shrink-0 text-amber-500" />
          ) : (
            <Folder className="size-4 shrink-0 text-amber-500/80" />
          )}
          <span className="min-w-0" title={description ?? folderName}>
            <span className="block truncate">{folderName}</span>
            {description && (
              <span className="block truncate text-xs font-normal text-muted-foreground">
                {description}
              </span>
            )}
          </span>
        </button>
      </ZonaSoltarDocumento>

      {expanded && !isEmpty && (
        <div className="relative space-y-0.5">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 w-px bg-border/70"
            style={{ left: `${depth * 12 + 15}px` }}
          />
          {subfoldersQuery.isError && (
            <p
              className="py-1 text-xs text-destructive"
              style={{ paddingLeft: `${(depth + 1) * 12 + 24}px` }}
            >
              Error al cargar subcarpetas.
            </p>
          )}
          {subfolders.map((child) => (
            <FolderTreeNode
              key={child.id}
              folderId={child.id}
              folderName={child.name}
              description={textoDeNodo(child, "cm:description")}
              site={site}
              parentPath={displayPath}
              rootFolderId={rootFolderId}
              ancestors={[...ancestors, { folderId, folderName }]}
              depth={depth + 1}
              selectedFolderId={selectedFolderId}
              pathIds={pathIds}
              onSelectFolder={onSelectFolder}
              onDropDocumento={onDropDocumento}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export interface SiteNodeProps {
  site: AlfrescoUserSite;
  selectedFolderId: string | null;
  pathIds: string[];
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
  onDropDocumento?: FolderNodeProps["onDropDocumento"];
}
