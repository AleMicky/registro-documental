import {
  FolderOpen,
  FolderTree,
  List,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AlfrescoFolderPermissions } from "@/modules/alfresco";
import { formatAlfrescoSiteRole } from "../constants";
import type { SelectedSpaceFolder } from "../types";

interface CarpetaSeleccionadaCardProps {
  selectedFolder: SelectedSpaceFolder | null;
  permissions?: AlfrescoFolderPermissions;
  isCheckingPermissions: boolean;
  permissionsError?: string | null;
  isRefreshingFolder?: boolean;
  onRefreshFolder?: () => void;
  onUploadClick: () => void;
  onSwitchToAll?: () => void;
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

  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <CardContent className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
          <FolderOpen className="size-5 text-amber-500" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2
              className="min-w-0 truncate text-base font-semibold text-foreground"
              title={selectedFolder.folderName}
            >
              {selectedFolder.folderName}
            </h2>
            <Badge variant="outline" className="h-5 px-1.5 text-[11px] font-normal">
              {selectedFolder.siteTitle}
            </Badge>
            <Badge variant="secondary" className="h-5 px-1.5 text-[11px] font-normal">
              {formatAlfrescoSiteRole(selectedFolder.siteRole)}
            </Badge>

            {/* Inline permission status pill */}
            {isCheckingPermissions ? (
              <Badge
                variant="outline"
                className="h-5 gap-1 px-1.5 text-[11px] font-normal text-muted-foreground"
              >
                <Loader2 className="size-2.5 animate-spin" />
                Verificando...
              </Badge>
            ) : permissionsError ? (
              <Badge
                variant="outline"
                title={permissionsError}
                className="h-5 gap-1 border-destructive/35 bg-destructive/10 px-1.5 text-[11px] font-medium text-destructive"
              >
                <ShieldAlert className="size-2.5" />
                Error de permisos
              </Badge>
            ) : permissions ? (
              <Badge
                variant="outline"
                title={permissions.reason}
                className={cn(
                  "h-5 gap-1 px-1.5 text-[11px] font-medium",
                  permissions.canUpload
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                )}
              >
                {permissions.canUpload ? (
                  <ShieldCheck className="size-2.5" />
                ) : (
                  <ShieldAlert className="size-2.5" />
                )}
                {permissions.canUpload ? "Carga habilitada" : "Solo lectura"}
              </Badge>
            ) : null}
          </div>

          <p
            className="truncate font-mono text-[11px] text-muted-foreground"
            title={permissions?.folderPath ?? selectedFolder.displayPath}
          >
            {permissions?.folderPath ?? selectedFolder.displayPath}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onRefreshFolder && (
            <Button
              type="button"
              variant="outline"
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
