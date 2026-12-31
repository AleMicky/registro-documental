import { Building2, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ZonaSoltarDocumento } from "@/modules/documentos/components/ZonaSoltarDocumento";
import { useNodeExpansion } from "@/modules/documentos/components/mis-espacios-tree/useNodeExpansion";
import { textoDeNodo, useAlfrescoSubfolders } from "@/modules/alfresco";
import type { SelectedSpaceFolder } from "@/modules/documentos/types";
import { DOCUMENT_LIBRARY_LABEL } from "@/modules/documentos/utils/folder-navigation.utils";
import { formatAlfrescoSiteRole } from "@/modules/documentos/constants";
import {
  FolderTreeNode,
  type SiteNodeProps,
} from "@/modules/documentos/components/mis-espacios-tree/FolderTreeNode";

export function SiteTreeNode({
  site,
  selectedFolderId,
  pathIds,
  onSelectFolder,
  onDropDocumento,
}: SiteNodeProps) {
  const { expanded, toggle } = useNodeExpansion(
    pathIds.includes(site.documentLibraryId ?? ""),
    selectedFolderId,
  );
  const subfoldersQuery = useAlfrescoSubfolders(
    site.documentLibraryId,
    expanded && Boolean(site.documentLibraryId),
  );
  const isSelected =
    Boolean(site.documentLibraryId) &&
    selectedFolderId === site.documentLibraryId;

  const subfolders = subfoldersQuery.data?.items ?? [];
  // Solo se sabe tras consultarla; hasta entonces conserva la flecha.
  const isEmpty = subfoldersQuery.isSuccess && subfolders.length === 0;

  const root: SelectedSpaceFolder | null = site.documentLibraryId
    ? {
        folderId: site.documentLibraryId,
        folderName: DOCUMENT_LIBRARY_LABEL,
        siteId: site.id,
        siteTitle: site.title,
        siteRole: site.role,
        displayPath: `${site.title} / ${DOCUMENT_LIBRARY_LABEL}`,
        rootFolderId: site.documentLibraryId,
        ancestors: [],
      }
    : null;

  return (
    <div className="space-y-0.5">
      <ZonaSoltarDocumento
        onDropDocumento={
          onDropDocumento && root
            ? (documento) => onDropDocumento(root, documento)
            : undefined
        }
        onHover={expanded || isEmpty ? undefined : toggle}
        className={cn(
          "relative flex items-center gap-1 rounded-md px-1.5 py-1.5 text-[13px] transition-colors",
          isSelected
            ? "bg-primary/10 text-primary before:absolute before:inset-y-1 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
            : "text-foreground hover:bg-muted/70",
        )}
      >
        {isEmpty ? (
          <span aria-hidden className="size-4.5 shrink-0" />
        ) : (
          <button
            type="button"
            disabled={!site.documentLibraryId}
            className="flex size-4.5 shrink-0 items-center justify-center rounded hover:bg-muted disabled:opacity-40"
            aria-expanded={expanded}
            aria-label={`${expanded ? "Contraer" : "Expandir"} ${site.title}`}
            onClick={(e) => {
              e.stopPropagation();
              if (site.documentLibraryId) {
                toggle();
              }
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
          disabled={!site.documentLibraryId}
          onClick={() => root && onSelectFolder(root)}
          aria-current={isSelected ? "location" : undefined}
          className="flex min-w-0 flex-1 items-center gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Building2 className="size-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium" title={site.title}>
              {site.title}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              {formatAlfrescoSiteRole(site.role)}
            </span>
          </span>
        </button>
      </ZonaSoltarDocumento>

      {expanded && !isEmpty && site.documentLibraryId && (
        <div className="relative space-y-0.5">
          <span
            aria-hidden
            className="absolute inset-y-0 left-[15px] w-px bg-border/70"
          />
          {subfoldersQuery.isError && (
            <p className="py-1 pl-7 text-xs text-destructive">
              No se pudieron cargar las carpetas del sitio.
            </p>
          )}
          {subfolders.map((child) => (
            <FolderTreeNode
              key={child.id}
              folderId={child.id}
              folderName={child.name}
              description={textoDeNodo(child, "cm:description")}
              site={site}
              parentPath={site.title}
              rootFolderId={site.documentLibraryId ?? undefined}
              ancestors={[]}
              depth={1}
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
