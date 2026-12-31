import {
  ChevronRight,
  FolderOpen,
  Loader2,
  MousePointerClick,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  type AlfrescoFolderPermissions,
  ModificadoPor,
} from "@/modules/alfresco";
import { formatAlfrescoSiteRole } from "../../constants";
import type { SelectedSpaceFolder } from "../../types";
import { getRoleBadgeClass } from "../mis-espacios-tree/MisEspaciosTree.shared";
import { MisEspaciosTree } from "../MisEspaciosTree";
import { CargaMasivaContenidoDestino } from "./CargaMasivaContenidoDestino";

interface Props {
  selectedFolder: SelectedSpaceFolder | null;
  folderPermissions?: AlfrescoFolderPermissions;
  isCheckingPermissions: boolean;
  permissionsError: string | null;
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
}

/** Paso 1: árbol de espacios a la izquierda y la carpeta elegida a la derecha. */
export function CargaMasivaDestino({
  selectedFolder,
  folderPermissions,
  isCheckingPermissions,
  permissionsError,
  onSelectFolder,
}: Props) {
  const canUpload = !permissionsError && Boolean(folderPermissions?.canUpload);
  // La biblioteca trae una descripción propia de Alfresco que no aporta.
  const description =
    selectedFolder && selectedFolder.folderId !== selectedFolder.rootFolderId
      ? folderPermissions?.folderDescription
      : null;
  const segments = selectedFolder?.displayPath.split(" / ") ?? [];

  return (
    <div className="grid min-w-0 flex-1 lg:grid-cols-[320px_minmax(0,1fr)]">
      <MisEspaciosTree
        selectedFolderId={selectedFolder?.folderId ?? null}
        pathIds={
          selectedFolder
            ? [
                selectedFolder.rootFolderId ?? "",
                ...(selectedFolder.ancestors ?? []).map((a) => a.folderId),
                selectedFolder.folderId,
              ]
            : []
        }
        onSelectFolder={onSelectFolder}
      />

      <div
        aria-live="polite"
        className={cn(
          "flex min-h-72 min-w-0 flex-col gap-3 p-6 lg:p-8",
          !selectedFolder && "items-center justify-center text-center",
        )}
      >
        {!selectedFolder ? (
          <>
            <div className="flex size-12 items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 text-muted-foreground">
              <MousePointerClick className="size-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">¿Dónde se guardarán?</h2>
              <p className="max-w-sm text-xs text-muted-foreground">
                Elige un sitio o carpeta del árbol. Todos los archivos del lote
                se registrarán allí.
              </p>
            </div>
          </>
        ) : (
          <div className="w-full space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
                <FolderOpen className="size-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">
                  Los archivos se guardarán en
                </p>
                <h2 className="text-lg font-semibold tracking-tight break-words">
                  {selectedFolder.folderName}
                </h2>
              </div>
            </div>

            {description && (
              <p className="text-sm break-words text-foreground/80">
                {description}
              </p>
            )}

            <dl className="grid gap-x-4 gap-y-2.5 text-xs sm:grid-cols-[7rem_minmax(0,1fr)]">
              <dt className="text-muted-foreground">Ubicación</dt>
              <dd>
                <ol className="flex flex-wrap items-center gap-1">
                  {segments.map((segment, index) => (
                    <li
                      key={`${index}-${segment}`}
                      className="flex min-w-0 items-center gap-1"
                    >
                      {index > 0 && (
                        <ChevronRight
                          className="size-3 shrink-0 text-muted-foreground"
                          aria-hidden
                        />
                      )}
                      <span className="break-words">{segment}</span>
                    </li>
                  ))}
                </ol>
              </dd>
              {selectedFolder.siteRole && (
                <>
                  <dt className="text-muted-foreground">Tu rol</dt>
                  <dd>
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 px-2 text-[11px] font-medium",
                        getRoleBadgeClass(selectedFolder.siteRole),
                      )}
                    >
                      {formatAlfrescoSiteRole(selectedFolder.siteRole)}
                    </Badge>
                  </dd>
                </>
              )}
              {folderPermissions?.folderModifiedAt && (
                <>
                  <dt className="text-muted-foreground">Último cambio</dt>
                  <dd>
                    <ModificadoPor
                      fecha={folderPermissions.folderModifiedAt}
                      usuario={folderPermissions.folderModifiedBy}
                    />
                  </dd>
                </>
              )}
            </dl>

            <div
              className={cn(
                "flex w-fit max-w-full items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs",
                isCheckingPermissions
                  ? "border-border bg-muted/30 text-muted-foreground"
                  : canUpload
                    ? "border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-400"
                    : "border-amber-500/40 bg-amber-500/8 text-amber-800 dark:text-amber-300",
              )}
            >
              {isCheckingPermissions ? (
                <Loader2 className="size-4 shrink-0 animate-spin" />
              ) : canUpload ? (
                <ShieldCheck className="size-4 shrink-0" />
              ) : (
                <ShieldAlert className="size-4 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-semibold">
                  {isCheckingPermissions
                    ? "Verificando permisos..."
                    : canUpload
                      ? "Puedes cargar archivos aquí"
                      : "No puedes cargar en esta carpeta"}
                </p>
                {!isCheckingPermissions && !canUpload && (
                  <p className="break-words">
                    {permissionsError ||
                      folderPermissions?.reason ||
                      "Elige otra carpeta del árbol."}
                  </p>
                )}
              </div>
            </div>

            <CargaMasivaContenidoDestino
              key={selectedFolder.folderId}
              folder={selectedFolder}
              onOpenFolder={onSelectFolder}
            />
          </div>
        )}
      </div>
    </div>
  );
}
