import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  Loader2,
  Lock,
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { textoDeNodo } from "@/modules/alfresco";
import {
  useNodePermissionsQuery,
  useRepoChildrenQuery,
} from "../hooks/useNodos";
import {
  type CarpetaAccion,
  SitioFolderContextMenu,
} from "./SitioFolderContextMenu";

export interface SelectedSiteFolder {
  nodeId: string;
  name: string;
  label: string;
  description?: string;
  modifiedAt?: string;
  modifiedBy?: string;
  canRenameOrDelete: boolean;
  /** Nombres de las carpetas que la contienen, desde la raíz. */
  ancestors: string[];
}

interface FolderNodeRowProps {
  nodeId: string;
  name: string;
  label: string;
  description?: string;
  modifiedAt?: string;
  modifiedBy?: string;
  depth: number;
  canRenameOrDelete: boolean;
  defaultExpanded?: boolean;
  isCustomAccess?: boolean;
  ancestors: string[];
  selectedNodeId: string;
  /** Carpeta que no se muestra, ni lo que contiene. */
  ocultarId?: string;
  /** Muestra la descripción debajo del nombre de cada carpeta. */
  mostrarDescripcion?: boolean;
  onSelect: (folder: SelectedSiteFolder) => void;
  onAction?: (folder: SelectedSiteFolder, accion: CarpetaAccion) => void;
}

function FolderNodeRow({
  nodeId,
  name,
  label,
  description,
  modifiedAt,
  modifiedBy,
  depth,
  canRenameOrDelete,
  defaultExpanded = false,
  isCustomAccess = false,
  ancestors,
  selectedNodeId,
  ocultarId,
  mostrarDescripcion = false,
  onSelect,
  onAction,
}: FolderNodeRowProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const childrenQuery = useRepoChildrenQuery(nodeId, expanded, true);
  const isSelected = selectedNodeId === nodeId;
  const subFolders = (childrenQuery.data?.items ?? []).filter(
    (item) => item.id !== ocultarId,
  );
  const folder: SelectedSiteFolder = {
    nodeId,
    name,
    label,
    description,
    modifiedAt,
    modifiedBy,
    canRenameOrDelete,
    ancestors,
  };

  const row = (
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
        onClick={() => {
          setExpanded(true);
          onSelect(folder);
        }}
        aria-current={isSelected ? "true" : undefined}
        title={description ? `${label}: ${description}` : label}
        className="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-left"
      >
        {expanded ? (
          <FolderOpen className="size-3.5 shrink-0 text-amber-500" />
        ) : (
          <Folder className="size-3.5 shrink-0 text-amber-500/85" />
        )}
        <span className="min-w-0">
          <span className="block truncate">{label}</span>
          {mostrarDescripcion && description && (
            <span className="line-clamp-2 whitespace-normal break-words text-[11px] font-normal leading-snug text-muted-foreground">
              {description}
            </span>
          )}
        </span>
        {isCustomAccess && (
          <span
            className="shrink-0"
            title="Acceso personalizado"
            role="img"
            aria-label="Acceso personalizado"
          >
            <Lock className="size-3 text-amber-600" />
          </span>
        )}
      </button>

      {onAction && (
        <button
          type="button"
          onClick={() => {
            setExpanded(true);
            onAction(folder, "crear");
          }}
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100",
            !isSelected && "opacity-0",
          )}
          aria-label={`Nueva subcarpeta en ${label}`}
          title="Nueva subcarpeta aquí"
        >
          <FolderPlus className="size-3" />
        </button>
      )}
    </div>
  );

  return (
    <div className="min-w-0">
      {onAction ? (
        <SitioFolderContextMenu
          canRenameOrDelete={canRenameOrDelete}
          onOpen={() => onSelect(folder)}
          onAction={(accion) => {
            if (accion === "crear" || accion === "crear-varias") {
              setExpanded(true);
            }
            onAction(folder, accion);
          }}
        >
          {row}
        </SitioFolderContextMenu>
      ) : (
        row
      )}

      {expanded && subFolders.length > 0 && (
        <div className="space-y-0.5">
          {subFolders.map((child) => (
            <FolderNodeRow
              key={child.id}
              nodeId={child.id}
              name={child.name}
              label={child.name}
              description={textoDeNodo(child, "cm:description")}
              modifiedAt={child.modifiedAt}
              modifiedBy={child.modifiedByUser?.displayName}
              depth={depth + 1}
              canRenameOrDelete
              isCustomAccess={child.accesoPersonalizado}
              ancestors={[...ancestors, label]}
              selectedNodeId={selectedNodeId}
              ocultarId={ocultarId}
              mostrarDescripcion={mostrarDescripcion}
              onSelect={onSelect}
              onAction={onAction}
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
  selectedNodeId: string;
  /** Carpeta que no se muestra, ni lo que contiene. */
  ocultarId?: string;
  /** Muestra la descripción debajo del nombre de cada carpeta. */
  mostrarDescripcion?: boolean;
  onSelect: (folder: SelectedSiteFolder) => void;
  onAction?: (folder: SelectedSiteFolder, accion: CarpetaAccion) => void;
}

export function SitioFolderTree({
  documentLibraryId,
  siteTitle,
  selectedNodeId,
  ocultarId,
  mostrarDescripcion = false,
  onSelect,
  onAction,
}: SitioFolderTreeProps) {
  // La raíz no llega en ningún listado de hijos: se consulta aparte.
  const rootPerms = useNodePermissionsQuery(documentLibraryId).data;
  const isRootCustom =
    rootPerms !== undefined &&
    (!rootPerms.isInheritanceEnabled || rootPerms.locallySet.length > 0);

  return (
    <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
      <div className="border-b border-border/70 px-3.5 py-2.5">
        <h3 className="truncate text-xs font-semibold tracking-tight text-foreground">
          Árbol del Sitio
        </h3>
      </div>
      <CardContent className="max-h-[560px] overflow-y-auto p-2">
        <FolderNodeRow
          nodeId={documentLibraryId}
          name="documentLibrary"
          label={`Biblioteca (${siteTitle})`}
          depth={0}
          canRenameOrDelete={false}
          ancestors={[]}
          defaultExpanded
          isCustomAccess={isRootCustom}
          selectedNodeId={selectedNodeId}
          ocultarId={ocultarId}
          mostrarDescripcion={mostrarDescripcion}
          onSelect={onSelect}
          onAction={onAction}
        />
      </CardContent>
    </Card>
  );
}
