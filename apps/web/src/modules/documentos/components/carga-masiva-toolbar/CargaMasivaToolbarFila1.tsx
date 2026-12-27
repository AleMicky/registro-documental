import type { AlfrescoFolderPermissions } from "@/modules/alfresco/types/alfresco.types";
import {
  Download,
  FolderTree,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Undo2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SelectedSpaceFolder } from "@/modules/documentos/types";
interface CargaMasivaToolbarFila1Props {
  isUploading: boolean;
  setDraftFolder: React.Dispatch<
    React.SetStateAction<SelectedSpaceFolder | null>
  >;
  selectedFolder: SelectedSpaceFolder | null;
  setFolderPickerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isCheckingPermissions: boolean;
  permissionsError: string | null | undefined;
  folderPermissions: AlfrescoFolderPermissions | undefined;
  hasRows: boolean;
  onExportCsv: () => void;
  csvInputRef: React.RefObject<HTMLInputElement | null>;
  onImportCsvFile: (file: File) => void;
  canUndo: boolean;
  onUndo: () => void;
}

export function CargaMasivaToolbarFila1({
  isUploading,
  setDraftFolder,
  selectedFolder,
  setFolderPickerOpen,
  isCheckingPermissions,
  permissionsError,
  folderPermissions,
  hasRows,
  onExportCsv,
  csvInputRef,
  onImportCsvFile,
  canUndo,
  onUndo,
}: CargaMasivaToolbarFila1Props) {
  return (
    <div className="flex flex-col gap-2.5 bg-muted/20 px-3.5 py-2.5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          Destino
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isUploading}
            className="h-8 max-w-[300px] gap-1.5 text-xs"
            onClick={() => {
              setDraftFolder(selectedFolder);
              setFolderPickerOpen(true);
            }}
          >
            <FolderTree className="size-3.5 shrink-0 text-amber-500" />
            <span className="truncate">
              {selectedFolder
                ? selectedFolder.displayPath
                : "Elegir carpeta en Alfresco..."}
            </span>
          </Button>

          {selectedFolder &&
            (isCheckingPermissions ? (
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
            ) : folderPermissions ? (
              <Badge
                variant="outline"
                title={folderPermissions.reason}
                className={cn(
                  "h-5 gap-1 px-1.5 text-[11px] font-medium",
                  folderPermissions.canUpload
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                )}
              >
                {folderPermissions.canUpload ? (
                  <ShieldCheck className="size-2.5" />
                ) : (
                  <ShieldAlert className="size-2.5" />
                )}
                {folderPermissions.canUpload
                  ? "Carga habilitada"
                  : "Solo lectura"}
              </Badge>
            ) : null)}
        </div>
      </div>

      {/* Acciones de vista y CSV */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!hasRows}
          className="h-7.5 gap-1.5 px-2.5 text-xs"
          title="Exportar grilla actual como plantilla CSV para Excel"
          onClick={onExportCsv}
        >
          <Download className="size-3.5" />
          Exportar CSV
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!hasRows || isUploading}
          className="h-7.5 gap-1.5 px-2.5 text-xs"
          title="Importar valores desde CSV emparejando por nombre de archivo o fila"
          onClick={() => csvInputRef.current?.click()}
        >
          <Upload className="size-3.5" />
          Importar CSV
        </Button>
        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportCsvFile(file);
            e.target.value = "";
          }}
        />

        <Button
          type="button"
          size="icon"
          variant="outline"
          className="size-7.5"
          disabled={!canUndo || isUploading}
          title="Deshacer último cambio masivo (Ctrl+Z)"
          aria-label="Deshacer"
          onClick={onUndo}
        >
          <Undo2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
