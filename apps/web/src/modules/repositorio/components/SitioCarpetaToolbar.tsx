import {
  ChevronRight,
  Copy,
  FolderKanban,
  FolderLock,
  FolderPlus,
  ListPlus,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ModificadoPor } from "@/modules/alfresco";
import type { CarpetaAccion } from "./SitioFolderContextMenu";
import type { SelectedSiteFolder } from "./SitioFolderTree";

interface SitioCarpetaToolbarProps {
  folder: SelectedSiteFolder;
  onAction: (accion: CarpetaAccion) => void;
}

export function SitioCarpetaToolbar({
  folder,
  onAction,
}: SitioCarpetaToolbarProps) {
  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardContent className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="min-w-0">
          {folder.ancestors.length > 0 && (
            <p className="flex min-w-0 flex-wrap items-center gap-0.5 text-xs text-muted-foreground">
              {folder.ancestors.map((ancestor, index) => (
                <span
                  // La ruta es posicional y puede repetir nombres.
                  key={`${index}-${ancestor}`}
                  className="flex min-w-0 items-center gap-0.5"
                >
                  <span className="max-w-40 truncate">{ancestor}</span>
                  <ChevronRight className="size-3 shrink-0" />
                </span>
              ))}
            </p>
          )}
          <p className="truncate text-sm font-semibold text-foreground">
            {folder.label}
          </p>
          {folder.canRenameOrDelete && (
            <p className="text-xs break-words whitespace-normal text-muted-foreground">
              {folder.description || "Sin descripción"}
            </p>
          )}
          <ModificadoPor
            fecha={folder.modifiedAt}
            usuario={folder.modifiedBy}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={() => onAction("crear")}
          >
            <FolderPlus className="size-3.5" />
            Nueva subcarpeta
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
            onClick={() => onAction("crear-varias")}
          >
            <ListPlus className="size-3.5" />
            Crear varias
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
            onClick={() => onAction("plantilla")}
          >
            <FolderKanban className="size-3.5" />
            Aplicar plantilla
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="size-8 p-0"
                aria-label="Más acciones de la carpeta"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {folder.canRenameOrDelete && (
                <DropdownMenuItem
                  className="text-xs"
                  onSelect={() => onAction("renombrar")}
                >
                  <Pencil className="size-3.5" />
                  Editar carpeta
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="text-xs"
                onSelect={() => onAction("acl")}
              >
                <FolderLock className="size-3.5" />
                Gestionar accesos
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-xs"
                onSelect={() => onAction("copiar-id")}
              >
                <Copy className="size-3.5" />
                Copiar nodeId
              </DropdownMenuItem>
              {folder.canRenameOrDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-xs text-destructive focus:text-destructive"
                    onSelect={() => onAction("eliminar")}
                  >
                    <Trash2 className="size-3.5" />
                    Eliminar
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
