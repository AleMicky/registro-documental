import {
  Building2,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Loader2,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

function getRoleBadgeClass(role: string): string {
  if (role === "SiteManager") {
    return "border-primary/25 bg-primary/10 text-primary";
  }
  if (role === "SiteCollaborator" || role === "SiteContributor") {
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  }
  return "border-border/70 bg-muted/50 text-muted-foreground";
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
          "group flex items-center gap-1 rounded-md py-1 pr-1.5 text-xs transition-colors",
          isSelected
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground/90 hover:bg-muted/70",
        )}
        style={{ paddingLeft: `${depth * 12 + 6}px` }}
      >
        <button
          type="button"
          className="flex size-4.5 shrink-0 items-center justify-center rounded hover:bg-muted"
          aria-label={expanded ? "Contraer carpeta" : "Expandir carpeta"}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((prev) => !prev);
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

        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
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
            <FolderOpen className="size-3.5 shrink-0 text-amber-500" />
          ) : (
            <Folder className="size-3.5 shrink-0 text-amber-500/80" />
          )}
          <span className="truncate" title={folderName}>
            {folderName}
          </span>
        </button>
      </div>

      {expanded && (
        <div className="space-y-0.5">
          {subfoldersQuery.isError && (
            <p
              className="py-1 text-[11px] text-destructive"
              style={{ paddingLeft: `${(depth + 1) * 12 + 24}px` }}
            >
              Error al cargar subcarpetas.
            </p>
          )}
          {!subfoldersQuery.isLoading &&
            !subfoldersQuery.isError &&
            subfolders.length === 0 && (
              <p
                className="py-0.5 text-[11px] text-muted-foreground/80"
                style={{ paddingLeft: `${(depth + 1) * 12 + 24}px` }}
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
          "flex items-center gap-1 rounded-md px-1.5 py-1.5 text-xs transition-colors",
          isSelected
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground hover:bg-muted/70",
        )}
      >
        <button
          type="button"
          disabled={!site.documentLibraryId}
          className="flex size-4.5 shrink-0 items-center justify-center rounded hover:bg-muted disabled:opacity-40"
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
              <Loader2 className="size-3 animate-spin text-muted-foreground" />
            ) : (
              <ChevronDown className="size-3 text-muted-foreground" />
            )
          ) : (
            <ChevronRight className="size-3 text-muted-foreground" />
          )}
        </button>

        <button
          type="button"
          disabled={!site.documentLibraryId}
          onClick={handleSelectSiteRoot}
          className="flex min-w-0 flex-1 items-center justify-between gap-1.5 text-left disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Building2 className="size-3.5 shrink-0 text-primary" />
            <span className="truncate font-medium" title={site.title}>
              {site.title}
            </span>
          </span>
          <Badge
            variant="outline"
            className={cn(
              "h-4 shrink-0 px-1.5 text-[9px] font-medium",
              getRoleBadgeClass(site.role),
            )}
          >
            {formatAlfrescoSiteRole(site.role)}
          </Badge>
        </button>
      </div>

      {expanded && site.documentLibraryId && (
        <div className="space-y-0.5">
          {subfoldersQuery.isError && (
            <p className="py-1 pl-7 text-[11px] text-destructive">
              No se pudieron cargar las carpetas del sitio.
            </p>
          )}
          {!subfoldersQuery.isLoading &&
            !subfoldersQuery.isError &&
            subfolders.length === 0 && (
              <p className="py-0.5 pl-7 text-[11px] text-muted-foreground/80">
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
  const [siteQuery, setSiteQuery] = useState("");

  const sites = useMemo(() => spacesQuery.data ?? [], [spacesQuery.data]);
  const filteredSites = useMemo(() => {
    const q = siteQuery.trim().toLowerCase();
    if (!q) return sites;
    return sites.filter(
      (s) =>
        s.title.toLowerCase().includes(q) || s.id.toLowerCase().includes(q),
    );
  }, [siteQuery, sites]);

  return (
    <Card className="h-fit gap-0 overflow-hidden border-border/80 py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <CardTitle className="truncate text-xs font-semibold">
            Mis espacios
          </CardTitle>
          {!spacesQuery.isLoading && (
            <Badge
              variant="secondary"
              className="h-4.5 px-1.5 font-mono text-[10px] tabular-nums"
            >
              {sites.length}
            </Badge>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
          title="Actualizar espacios"
          aria-label="Actualizar espacios"
          onClick={() => void spacesQuery.refetch()}
          disabled={spacesQuery.isFetching}
        >
          <RefreshCw
            className={cn(
              "size-3.5",
              spacesQuery.isFetching && "animate-spin",
            )}
          />
        </Button>
      </CardHeader>

      {sites.length > 3 && (
        <div className="border-b border-border/60 px-2.5 py-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={siteQuery}
              onChange={(e) => setSiteQuery(e.target.value)}
              placeholder="Filtrar sitio..."
              className="h-7.5 pl-7 pr-7 text-xs"
            />
            {siteQuery && (
              <button
                type="button"
                onClick={() => setSiteQuery("")}
                aria-label="Limpiar filtro"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        </div>
      )}

      <CardContent className="max-h-[calc(100vh-230px)] space-y-0.5 overflow-y-auto p-2">
        {spacesQuery.isLoading && (
          <div className="space-y-1.5 p-1">
            <Skeleton className="h-7 w-full rounded-md" />
            <Skeleton className="h-7 w-full rounded-md" />
            <Skeleton className="h-7 w-4/5 rounded-md" />
          </div>
        )}

        {spacesQuery.isError && (
          <ErrorAlert message={getApiErrorMessage(spacesQuery.error)} />
        )}

        {!spacesQuery.isLoading && !spacesQuery.isError && sites.length === 0 && (
          <div className="rounded-lg border border-dashed p-3.5 text-center text-[11px] leading-relaxed text-muted-foreground">
            Tu cuenta{username ? ` (${username})` : ""} aún no pertenece a
            ningún sitio en Alfresco. Agrégala como miembro de un sitio para ver
            sus carpetas aquí.
          </div>
        )}

        {!spacesQuery.isLoading &&
          !spacesQuery.isError &&
          sites.length > 0 &&
          filteredSites.length === 0 && (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Sin coincidencias para «{siteQuery}».
            </p>
          )}

        {!spacesQuery.isLoading &&
          !spacesQuery.isError &&
          filteredSites.map((site) => (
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
