import { RefreshCw, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useMyAlfrescoSpaces } from "@/modules/alfresco";
import { useAuthStore } from "@/store";
import { type MisEspaciosTreeProps } from "@/modules/documentos/components/mis-espacios-tree/MisEspaciosTree.shared";
import { SiteTreeNode } from "@/modules/documentos/components/mis-espacios-tree/SiteTreeNode";

export function MisEspaciosTree({
  selectedFolderId,
  pathIds = [],
  onSelectFolder,
  onDropDocumento,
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
    <Card className="min-w-0 gap-0 rounded-none border-0 border-b border-border/70 bg-transparent py-0 shadow-none lg:border-r lg:border-b-0">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <CardTitle className="truncate text-xs font-semibold">
            Mis espacios
          </CardTitle>
          {!spacesQuery.isLoading && (
            <Badge
              variant="secondary"
              className="h-4.5 px-1.5 font-mono text-[11px] tabular-nums"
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
            className={cn("size-3.5", spacesQuery.isFetching && "animate-spin")}
          />
        </Button>
      </div>

      {sites.length > 3 && (
        <div className="px-2 py-2">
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

        {!spacesQuery.isLoading &&
          !spacesQuery.isError &&
          sites.length === 0 && (
            <div className="rounded-lg border border-dashed p-3.5 text-center text-[11px] leading-relaxed text-muted-foreground">
              Tu cuenta{username ? ` (${username})` : ""} aún no pertenece a
              ningún sitio en Alfresco. Agrégala como miembro de un sitio para
              ver sus carpetas aquí.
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
              pathIds={pathIds}
              onSelectFolder={onSelectFolder}
              onDropDocumento={onDropDocumento}
            />
          ))}
      </CardContent>
    </Card>
  );
}
