import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  Loader2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useRepoChildrenQuery } from "../hooks/useNodos";

export interface SelectedSiteFolder {
  nodeId: string;
  name: string;
  label: string;
  canRenameOrDelete: boolean;
}

interface FolderNodeRowProps {
  nodeId: string;
  name: string;
  label: string;
  depth: number;
  canRenameOrDelete: boolean;
  defaultExpanded?: boolean;
  selectedNodeId: string;
  onSelect: (folder: SelectedSiteFolder) => void;
}

function FolderNodeRow({
  nodeId,
  name,
  label,
  depth,
  canRenameOrDelete,
  defaultExpanded = false,
  selectedNodeId,
  onSelect,
}: FolderNodeRowProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const childrenQuery = useRepoChildrenQuery(nodeId, expanded, true);
  const isSelected = selectedNodeId === nodeId;
  const subFolders = childrenQuery.data?.items ?? [];

  return (
    <div className="min-w-0">
      <div
        className={cn(
          "group flex min-w-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs transition-colors",
          isSelected
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground/90 hover:bg-muted/70",
        )}
        style={{ paddingLeft: `${depth * 14 + 6}px` }}
      >
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex size-5 shrink-0 items-center justify-center rounded hover:bg-muted"
          aria-label={expanded ? "Contraer carpeta" : "Expandir carpeta"}
        >
          {expanded && childrenQuery.isLoading ? (
            <Loader2 className="size-3 animate-spin text-muted-foreground" />
          ) : expanded ? (
            <ChevronDown className="size-3 text-muted-foreground" />
          ) : (
            <ChevronRight className="size-3 text-muted-foreground" />
          )}
        </button>

        <button
          type="button"
          onClick={() =>
            onSelect({ nodeId, name, label, canRenameOrDelete })
          }
          className="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-left"
        >
          {expanded ? (
            <FolderOpen className="size-3.5 shrink-0 text-amber-500" />
          ) : (
            <Folder className="size-3.5 shrink-0 text-amber-500/85" />
          )}
          <span className="truncate">{label}</span>
        </button>
      </div>

      {expanded && subFolders.length > 0 && (
        <div className="space-y-0.5">
          {subFolders.map((child) => (
            <FolderNodeRow
              key={child.id}
              nodeId={child.id}
              name={child.name}
              label={child.name}
              depth={depth + 1}
              canRenameOrDelete
              selectedNodeId={selectedNodeId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface SitioFolderTreeProps {
  documentLibraryId: string;
  siteTitle: string;
  selectedFolder: SelectedSiteFolder;
  onSelect: (folder: SelectedSiteFolder) => void;
  onCreateSubfolder: () => void;
}

export function SitioFolderTree({
  documentLibraryId,
  siteTitle,
  selectedFolder,
  onSelect,
  onCreateSubfolder,
}: SitioFolderTreeProps) {
  return (
    <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
      <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
        <h3 className="truncate text-xs font-semibold tracking-tight text-foreground">
          Árbol del Sitio
        </h3>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 shrink-0 gap-1 px-2 text-[11px]"
          onClick={onCreateSubfolder}
        >
          <FolderPlus className="size-3" />
          Subcarpeta
        </Button>
      </div>
      <CardContent className="max-h-[560px] overflow-y-auto p-2">
        <FolderNodeRow
          nodeId={documentLibraryId}
          name="documentLibrary"
          label={`Biblioteca (${siteTitle})`}
          depth={0}
          canRenameOrDelete={false}
          defaultExpanded
          selectedNodeId={selectedFolder.nodeId}
          onSelect={onSelect}
        />
      </CardContent>
    </Card>
  );
}
