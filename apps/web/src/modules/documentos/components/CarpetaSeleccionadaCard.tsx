import { Fragment } from "react";
import {
  ChevronRight,
  FolderTree,
  List,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  type AlfrescoFolderPermissions,
  ModificadoPor,
} from "@/modules/alfresco";
import type { SelectedSpaceFolder } from "../types";
import {
  toAncestorFolder,
  toRootFolder,
} from "../utils/folder-navigation.utils";

interface CarpetaSeleccionadaCardProps {
  selectedFolder: SelectedSpaceFolder | null;
  permissions?: AlfrescoFolderPermissions;
  isCheckingPermissions: boolean;
  permissionsError?: string | null;
  isRefreshingFolder?: boolean;
  onRefreshFolder?: () => void;
  onUploadClick: () => void;
  onSwitchToAll?: () => void;
  onNavigate: (folder: SelectedSpaceFolder) => void;
}

export function CarpetaSeleccionadaCard({
  selectedFolder,
  permissions,
  isCheckingPermissions,
  permissionsError,
  isRefreshingFolder = false,
  onRefreshFolder,
  onUploadClick,
  onSwitchToAll,
  onNavigate,
}: CarpetaSeleccionadaCardProps) {
  if (!selectedFolder) {
    return (
      <Card className="gap-0 border-dashed border-border/80 bg-muted/15 py-0 shadow-none">
        <CardContent className="flex flex-col items-center justify-center gap-2.5 px-6 py-10 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl border border-border/80 bg-background text-muted-foreground shadow-2xs">
            <FolderTree className="size-5" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-foreground">
              Selecciona un espacio o carpeta
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              Explora «Mis espacios» a la izquierda para consultar archivos en
              Alfresco, verificar permisos de carga y gestionar fichas
              documentales.
            </p>
          </div>
          {onSwitchToAll && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-1 h-8 gap-1.5 text-xs"
              onClick={onSwitchToAll}
            >
              <List className="size-3.5" />
              Ver todos los registros
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const canUpload = !isCheckingPermissions && Boolean(permissions?.canUpload);
  const root = toRootFolder(selectedFolder);
  // La biblioteca trae una descripción propia de Alfresco que no aporta.
  const description =
    selectedFolder.folderId !== selectedFolder.rootFolderId
      ? permissions?.folderDescription
      : null;
  const parents = [
    { label: selectedFolder.siteTitle, target: root },
    ...(selectedFolder.ancestors ?? []).map((crumb, index) => ({
      label: crumb.folderName,
      target: toAncestorFolder(selectedFolder, index),
    })),
  ];

  return (
    <Card className="gap-0 rounded-none border-0 border-b border-border/70 py-0 shadow-none">
      <CardContent className="flex flex-col gap-3 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
          title={permissions?.folderPath ?? selectedFolder.displayPath}
        >
          {parents.map(({ label, target }, index) => (
            <Fragment key={`${index}-${label}`}>
              <button
                type="button"
                disabled={!target}
                onClick={() => target && onNavigate(target)}
                className="max-w-40 truncate rounded px-1 text-sm text-muted-foreground transition-colors enabled:hover:bg-muted enabled:hover:text-foreground"
              >
                {label}
              </button>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
            </Fragment>
          ))}
          <h2 className="min-w-0 truncate text-sm font-semibold text-foreground">
            {selectedFolder.folderName}
          </h2>

          {/* Solo se avisa cuando algo impide cargar */}
          {isCheckingPermissions ? (
            <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
          ) : permissionsError ? (
            <Badge
              variant="outline"
              title={permissionsError}
              className="ml-1 gap-1 border-destructive/35 bg-destructive/10 text-destructive"
            >
              <ShieldAlert className="size-3" />
              Error de permisos
            </Badge>
          ) : permissions && !permissions.canUpload ? (
            <Badge
              variant="outline"
              title={permissions.reason}
              className="ml-1 gap-1 border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300"
            >
              <ShieldAlert className="size-3" />
              Solo lectura
            </Badge>
          ) : null}
          {description && (
            <p className="w-full px-1 text-xs break-words whitespace-normal text-muted-foreground">
              {description}
            </p>
          )}
          {permissions?.folderModifiedAt && (
            <div className="w-full px-1">
              <ModificadoPor
                fecha={permissions.folderModifiedAt}
                usuario={permissions.folderModifiedBy}
              />
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onRefreshFolder && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              title="Actualizar archivos de la carpeta"
              aria-label="Actualizar carpeta"
              disabled={isRefreshingFolder}
              onClick={onRefreshFolder}
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  isRefreshingFolder && "animate-spin",
                )}
              />
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={onUploadClick}
            disabled={!canUpload}
            className="h-8 gap-1.5 px-3 text-xs"
            title={
              canUpload
                ? "Subir nuevo documento en esta carpeta"
                : permissions?.reason || "Sin permiso de carga en esta carpeta"
            }
          >
            <Upload className="size-3.5" />
            Subir documento
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
