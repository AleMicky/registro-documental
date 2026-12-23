import type { BulkDestinationMode } from "@/modules/documentos/types/carga-masiva.types";
import type { Expediente } from "@/modules/expedientes/types/expediente.types";
import type { AlfrescoFolderPermissions } from "@/modules/alfresco/types/alfresco.types";
import {
  Download,
  FolderOpen,
  FolderTree,
  ListChecks,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Undo2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { SelectedSpaceFolder } from "@/modules/documentos/types";
import {
  NONE_VALUE,
  CURRENT_YEAR,
} from "@/modules/documentos/components/carga-masiva-toolbar/CargaMasivaToolbar.shared";

interface CargaMasivaToolbarFila1Props {
  isUploading: boolean;
  onDestinationModeChange: (mode: BulkDestinationMode) => void;
  destinationMode: BulkDestinationMode;
  commonExpedienteId: string;
  onCommonExpedienteChange: (id: string) => void;
  openExpedientes: Expediente[];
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
  onDestinationModeChange,
  destinationMode,
  commonExpedienteId,
  onCommonExpedienteChange,
  openExpedientes,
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

        <div className="inline-flex rounded-md border border-border/80 bg-background p-0.5 text-[11px]">
          {(
            [
              {
                key: "expediente",
                label: "Expediente común",
                icon: FolderOpen,
              },
              {
                key: "folder",
                label: "Carpeta Alfresco",
                icon: FolderTree,
              },
              {
                key: "per_row",
                label: "Por fila",
                icon: ListChecks,
              },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              disabled={isUploading}
              onClick={() => onDestinationModeChange(key)}
              className={cn(
                "inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-colors disabled:opacity-50",
                destinationMode === key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3" />
              {label}
            </button>
          ))}
        </div>

        {destinationMode === "expediente" && (
          <Select
            value={commonExpedienteId || NONE_VALUE}
            disabled={isUploading}
            onValueChange={(val) =>
              onCommonExpedienteChange(val === NONE_VALUE ? "" : val)
            }
          >
            <SelectTrigger className="h-8 w-full text-xs sm:w-72">
              <SelectValue placeholder="Seleccionar expediente destino..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>
                Sin expediente (carpeta Documentos/{CURRENT_YEAR})
              </SelectItem>
              {openExpedientes.map((exp) => (
                <SelectItem key={exp.id} value={exp.id}>
                  {exp.codigo} — {exp.titulo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {destinationMode === "folder" && (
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
                  className="h-5 gap-1 px-1.5 text-[10px] font-normal text-muted-foreground"
                >
                  <Loader2 className="size-2.5 animate-spin" />
                  Verificando...
                </Badge>
              ) : permissionsError ? (
                <Badge
                  variant="outline"
                  title={permissionsError}
                  className="h-5 gap-1 border-destructive/35 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive"
                >
                  <ShieldAlert className="size-2.5" />
                  Error de permisos
                </Badge>
              ) : folderPermissions ? (
                <Badge
                  variant="outline"
                  title={folderPermissions.reason}
                  className={cn(
                    "h-5 gap-1 px-1.5 text-[10px] font-medium",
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
        )}

        {destinationMode === "per_row" && (
          <span className="text-[11px] text-muted-foreground">
            Asigna un expediente distinto en cada fila (o déjalo vacío para
            guardar en Documentos/{CURRENT_YEAR}).
          </span>
        )}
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
