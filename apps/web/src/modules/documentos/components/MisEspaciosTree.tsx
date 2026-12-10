import {
  Building2,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  type AlfrescoUserSite,
  useAlfrescoSubfolders,
  useMyAlfrescoSpaces,
} from "@/modules/alfresco";
import { useAuthStore } from "@/store";
import { formatAlfrescoSiteRole } from "../schemas/documento.schema";
import type { SelectedSpaceFolder } from "../types/documento.types";

interface MisEspaciosTreeProps {
  selectedFolderId: string | null;
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
}

function getRoleBadgeVariant(
  role: string,
): "default" | "secondary" | "outline" {
  if (role === "SiteManager") return "default";
  if (role === "SiteCollaborator" || role === "SiteContributor") {
    return "secondary";
  }
  return "outline";
}

interface FolderNodeProps {
  folderId: string;
  folderName: string;
  site: AlfrescoUserSite;
  parentPath: string;
  depth: number;
  selectedFolderId: string | null;
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
}

function FolderTreeNode({
  folderId,
  folderName,
  site,
  parentPath,
  depth,
  selectedFolderId,
  onSelectFolder,
}: FolderNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const subfoldersQuery = useAlfrescoSubfolders(folderId, expanded);
  const isSelected = selectedFolderId === folderId;
  const displayPath = `${parentPath} / ${folderName}`;

  const subfolders = subfoldersQuery.data?.items ?? [];

  return (
    <div>
      <div
        className={cn(
          "group flex items-center gap-1 rounded-md py-1.5 pr-2 text-sm transition-colors",
          isSelected
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground hover:bg-muted/70",
        )}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        <button
          type="button"
          className="flex size-5 shrink-0 items-center justify-center rounded hover:bg-muted"
          aria-label={expanded ? "Contraer carpeta" : "Expandir carpeta"}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((prev) => !prev);
          }}
        >
          {expanded ? (
            subfoldersQuery.isLoading ? (
              <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
            ) : (
              <ChevronDown className="size-3.5 text-muted-foreground" />
            )
          ) : (
            <ChevronRight className="size-3.5 text-muted-foreground" />
          )}
        </button>

        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          onClick={() =>
            onSelectFolder({
              folderId,
              folderName,
              siteId: site.id,
              siteTitle: site.title,
              siteRole: site.role,
              displayPath,
            })
          }
        >
          {isSelected || expanded ? (
            <FolderOpen className="size-4 shrink-0 text-amber-500" />
          ) : (
            <Folder className="size-4 shrink-0 text-amber-500/80" />
          )}
          <span className="truncate">{folderName}</span>
        </button>
      </div>

      {expanded && (
        <div>
          {subfoldersQuery.isError && (
            <p
              className="py-1 text-xs text-destructive"
              style={{ paddingLeft: `${(depth + 1) * 14 + 28}px` }}
            >
              Error al cargar subcarpetas.
            </p>
          )}
          {!subfoldersQuery.isLoading &&
            !subfoldersQuery.isError &&
            subfolders.length === 0 && (
              <p
                className="py-1 text-xs text-muted-foreground"
                style={{ paddingLeft: `${(depth + 1) * 14 + 28}px` }}
              >
                Sin subcarpetas
              </p>
            )}
          {subfolders.map((child) => (
            <FolderTreeNode
              key={child.id}
              folderId={child.id}
              folderName={child.name}
              site={site}
              parentPath={displayPath}
              depth={depth + 1}
              selectedFolderId={selectedFolderId}
              onSelectFolder={onSelectFolder}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface SiteNodeProps {
  site: AlfrescoUserSite;
  selectedFolderId: string | null;
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
}

function SiteTreeNode({
  site,
  selectedFolderId,
  onSelectFolder,
}: SiteNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const subfoldersQuery = useAlfrescoSubfolders(
    site.documentLibraryId,
    expanded && Boolean(site.documentLibraryId),
  );
  const isSelected =
    Boolean(site.documentLibraryId) &&
    selectedFolderId === site.documentLibraryId;

  const subfolders = subfoldersQuery.data?.items ?? [];

  const handleSelectSiteRoot = () => {
    if (!site.documentLibraryId) return;
    onSelectFolder({
      folderId: site.documentLibraryId,
      folderName: "Biblioteca de documentos",
      siteId: site.id,
      siteTitle: site.title,
      siteRole: site.role,
      displayPath: `${site.title} / Biblioteca de documentos`,
    });
  };

  return (
    <div className="space-y-0.5">
      <div
        className={cn(
          "flex items-center gap-1 rounded-md px-1.5 py-2 text-sm transition-colors",
          isSelected
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground hover:bg-muted/70",
        )}
      >
        <button
          type="button"
          disabled={!site.documentLibraryId}
          className="flex size-5 shrink-0 items-center justify-center rounded hover:bg-muted disabled:opacity-40"
          aria-label={expanded ? "Contraer sitio" : "Expandir sitio"}
          onClick={(e) => {
            e.stopPropagation();
            if (site.documentLibraryId) {
              setExpanded((prev) => !prev);
            }
          }}
        >
          {expanded ? (
            subfoldersQuery.isLoading ? (
              <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
            ) : (
              <ChevronDown className="size-3.5 text-muted-foreground" />
            )
          ) : (
            <ChevronRight className="size-3.5 text-muted-foreground" />
          )}
        </button>

        <button
          type="button"
          disabled={!site.documentLibraryId}
          onClick={handleSelectSiteRoot}
          className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Building2 className="size-4 shrink-0 text-primary" />
            <span className="truncate font-medium">{site.title}</span>
          </span>
          <Badge
            variant={getRoleBadgeVariant(site.role)}
            className="shrink-0 text-[10px]"
          >
            {formatAlfrescoSiteRole(site.role)}
          </Badge>
        </button>
      </div>

      {expanded && site.documentLibraryId && (
        <div className="space-y-0.5">
          {subfoldersQuery.isError && (
            <p className="py-1 pl-8 text-xs text-destructive">
              No se pudieron cargar las carpetas del sitio.
            </p>
          )}
          {!subfoldersQuery.isLoading &&
            !subfoldersQuery.isError &&
            subfolders.length === 0 && (
              <p className="py-1 pl-8 text-xs text-muted-foreground">
                Sin subcarpetas en este sitio
              </p>
            )}
          {subfolders.map((child) => (
            <FolderTreeNode
              key={child.id}
              folderId={child.id}
              folderName={child.name}
              site={site}
              parentPath={site.title}
              depth={1}
              selectedFolderId={selectedFolderId}
              onSelectFolder={onSelectFolder}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function MisEspaciosTree({
  selectedFolderId,
  onSelectFolder,
}: MisEspaciosTreeProps) {
  const username = useAuthStore((state) => state.user?.username);
  const spacesQuery = useMyAlfrescoSpaces();
  const sites = spacesQuery.data ?? [];

  return (
    <Card className="h-fit">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">Mis espacios</CardTitle>
            <CardDescription className="text-xs">
              Sitios y carpetas de Alfresco a los que tu cuenta tiene acceso.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            title="Actualizar espacios"
            onClick={() => void spacesQuery.refetch()}
            disabled={spacesQuery.isFetching}
          >
            <RefreshCw
              className={cn(
                "size-4",
                spacesQuery.isFetching && "animate-spin",
              )}
            />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-1 pt-0">
        {spacesQuery.isLoading && (
          <div className="space-y-2 py-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-4/5" />
          </div>
        )}

        {spacesQuery.isError && (
          <ErrorAlert message={getApiErrorMessage(spacesQuery.error)} />
        )}

        {!spacesQuery.isLoading && !spacesQuery.isError && sites.length === 0 && (
          <div className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
            Tu cuenta{username ? ` (${username})` : ""} ya está sincronizada en
            Alfresco, pero aún no pertenece a ningún sitio. Agrégala como
            miembro de un sitio en Alfresco Share para ver tus carpetas aquí.
          </div>
        )}

        {!spacesQuery.isLoading &&
          !spacesQuery.isError &&
          sites.map((site) => (
            <SiteTreeNode
              key={site.id}
              site={site}
              selectedFolderId={selectedFolderId}
              onSelectFolder={onSelectFolder}
            />
          ))}
      </CardContent>
    </Card>
  );
}
