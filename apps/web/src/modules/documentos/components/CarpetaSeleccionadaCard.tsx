import {
  FolderOpen,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AlfrescoFolderPermissions } from "@/modules/alfresco";
import { formatAlfrescoSiteRole } from "../schemas/documento.schema";
import type { SelectedSpaceFolder } from "../types/documento.types";

interface CarpetaSeleccionadaCardProps {
  selectedFolder: SelectedSpaceFolder | null;
  permissions?: AlfrescoFolderPermissions;
  isCheckingPermissions: boolean;
  permissionsError?: string | null;
  onUploadClick: () => void;
}

export function CarpetaSeleccionadaCard({
  selectedFolder,
  permissions,
  isCheckingPermissions,
  permissionsError,
  onUploadClick,
}: CarpetaSeleccionadaCardProps) {
  if (!selectedFolder) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Carpeta seleccionada</CardTitle>
          <CardDescription>
            Elige un sitio o carpeta en «Mis espacios» para verificar tus
            permisos de carga en Alfresco y ver sus documentos.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const canUpload = !isCheckingPermissions && Boolean(permissions?.canUpload);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <FolderOpen className="size-4 shrink-0 text-amber-500" />
              <CardTitle className="truncate text-base">
                {selectedFolder.folderName}
              </CardTitle>
              <Badge variant="outline" className="text-xs">
                {selectedFolder.siteTitle}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                Rol: {formatAlfrescoSiteRole(selectedFolder.siteRole)}
              </Badge>
            </div>
            <CardDescription className="truncate font-mono text-xs">
              {permissions?.folderPath ?? selectedFolder.displayPath}
            </CardDescription>
          </div>

          <Button
            type="button"
            onClick={onUploadClick}
            disabled={!canUpload}
            className="shrink-0"
          >
            <Upload className="mr-2 size-4" />
            Subir documento
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {isCheckingPermissions && (
          <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            <span>
              Verificando en Alfresco si tu cuenta puede cargar documentos en
              esta carpeta...
            </span>
          </div>
        )}

        {!isCheckingPermissions && permissionsError && (
          <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            <ShieldAlert className="size-4 shrink-0" />
            <span>{permissionsError}</span>
          </div>
        )}

        {!isCheckingPermissions && !permissionsError && permissions && (
          <div
            className={
              permissions.canUpload
                ? "flex flex-wrap items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400"
                : "flex flex-wrap items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
            }
          >
            {permissions.canUpload ? (
              <ShieldCheck className="size-4 shrink-0" />
            ) : (
              <ShieldAlert className="size-4 shrink-0" />
            )}
            <span className="font-medium">
              {permissions.canUpload
                ? "Puedes cargar documentos en esta carpeta."
                : "Solo lectura: tu cuenta no tiene permiso de carga en esta carpeta."}
            </span>
            <span className="text-muted-foreground">({permissions.reason})</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
