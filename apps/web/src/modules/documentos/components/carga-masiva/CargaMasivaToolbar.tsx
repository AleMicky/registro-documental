import {
  Check,
  Download,
  FolderOpen,
  FolderTree,
  ListChecks,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AlfrescoFolderPermissions } from "@/modules/alfresco";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
} from "../../constants";
import type {
  BulkDefaults,
  BulkDestinationMode,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "../../types";
import { MisEspaciosTree } from "../MisEspaciosTree";

const NONE_VALUE = "__NONE__";
const CURRENT_YEAR = new Date().getFullYear();

interface CargaMasivaToolbarProps {
  destinationMode: BulkDestinationMode;
  commonExpedienteId: string;
  selectedFolder: SelectedSpaceFolder | null;
  folderPermissions?: AlfrescoFolderPermissions;
  isCheckingPermissions: boolean;
  permissionsError?: string | null;
  defaults: BulkDefaults;
  expedientes: Expediente[];
  tipos: CatTipoDocumental[];
  showMetadatos: boolean;
  metaColumnsCount: number;
  hasRows: boolean;
  selectedCount: number;
  canUndo: boolean;
  isUploading: boolean;
  onDestinationModeChange: (mode: BulkDestinationMode) => void;
  onCommonExpedienteChange: (id: string) => void;
  onSelectFolder: (folder: SelectedSpaceFolder) => void;
  onDefaultsChange: (next: BulkDefaults) => void;
  onApplyDefaults: (scope: "empty" | "selected" | "all") => void;
  onToggleMetadatos: () => void;
  onExportCsv: () => void;
  onImportCsvFile: (file: File) => void;
  onUndo: () => void;
}

export function CargaMasivaToolbar({
  destinationMode,
  commonExpedienteId,
  selectedFolder,
  folderPermissions,
  isCheckingPermissions,
  permissionsError,
  defaults,
  expedientes,
  tipos,
  showMetadatos,
  metaColumnsCount,
  hasRows,
  selectedCount,
  canUndo,
  isUploading,
  onDestinationModeChange,
  onCommonExpedienteChange,
  onSelectFolder,
  onDefaultsChange,
  onApplyDefaults,
  onToggleMetadatos,
  onExportCsv,
  onImportCsvFile,
  onUndo,
}: CargaMasivaToolbarProps) {
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);
  const [draftFolder, setDraftFolder] = useState<SelectedSpaceFolder | null>(
    selectedFolder,
  );
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const openExpedientes = expedientes.filter(
    (exp) =>
      Boolean(exp.alfrescoFolderId) &&
      exp.estado !== "CERRADO" &&
      exp.estado !== "ARCHIVADO",
  );

  return (
    <>
      <Card className="gap-0 overflow-hidden border-border/80 py-0">
        <CardContent className="divide-y divide-border/60 p-0">
          {/* Fila 1: Destino de carga */}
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
                  Asigna un expediente distinto en cada fila (o déjalo vacío
                  para guardar en Documentos/{CURRENT_YEAR}).
                </span>
              )}
            </div>

            {/* Acciones de vista y CSV */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={showMetadatos ? "secondary" : "outline"}
                className="h-7.5 gap-1.5 px-2.5 text-xs"
                onClick={onToggleMetadatos}
              >
                <SlidersHorizontal className="size-3.5" />
                Metadatos
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[10px] tabular-nums"
                >
                  {metaColumnsCount}
                </Badge>
              </Button>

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

          {/* Fila 2: Valores por defecto / Relleno masivo */}
          <div className="flex flex-wrap items-center gap-2 px-3.5 py-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              <Sparkles className="size-3 text-primary" />
              Valores por defecto
            </span>

            <Select
              value={defaults.tipoDocumental || NONE_VALUE}
              disabled={isUploading}
              onValueChange={(val) =>
                onDefaultsChange({
                  ...defaults,
                  tipoDocumental: val === NONE_VALUE ? "" : val,
                })
              }
            >
              <SelectTrigger className="h-7.5 w-full text-xs sm:w-48">
                <SelectValue placeholder="Tipo documental..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE_VALUE}>Sin tipo por defecto</SelectItem>
                {tipos.map((tipo) => (
                  <SelectItem key={tipo.id} value={tipo.codigo}>
                    {tipo.codigo} — {tipo.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={defaults.confidencialidad || NONE_VALUE}
              disabled={isUploading}
              onValueChange={(val) =>
                onDefaultsChange({
                  ...defaults,
                  confidencialidad:
                    val === NONE_VALUE
                      ? ""
                      : (val as DocumentoConfidencialidad),
                })
              }
            >
              <SelectTrigger className="h-7.5 w-full text-xs sm:w-36">
                <SelectValue placeholder="Confidencialidad..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE_VALUE}>Sin definir</SelectItem>
                {DOCUMENTO_CONFIDENCIALIDADES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {DOCUMENTO_CONFIDENCIALIDAD_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              value={defaults.comment}
              disabled={isUploading}
              onChange={(e) =>
                onDefaultsChange({ ...defaults, comment: e.target.value })
              }
              placeholder="Comentario de carga (opcional)..."
              className="h-7.5 w-full text-xs sm:w-52"
            />

            {hasRows && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={
                    isUploading ||
                    (!defaults.tipoDocumental && !defaults.confidencialidad)
                  }
                  className="h-7.5 px-2.5 text-xs"
                  onClick={() => onApplyDefaults("empty")}
                >
                  Aplicar a vacías
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={
                    isUploading ||
                    (!defaults.tipoDocumental && !defaults.confidencialidad)
                  }
                  className="h-7.5 px-2.5 text-xs"
                  onClick={() =>
                    onApplyDefaults(selectedCount > 0 ? "selected" : "all")
                  }
                >
                  {selectedCount > 0
                    ? `Aplicar a seleccionadas (${selectedCount})`
                    : "Aplicar a todas"}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Selector de carpeta de Alfresco reutilizando MisEspaciosTree */}
      <Dialog open={folderPickerOpen} onOpenChange={setFolderPickerOpen}>
        <DialogContent className="w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Seleccionar carpeta destino en Alfresco</DialogTitle>
            <DialogDescription>
              Elige el espacio o subcarpeta donde se almacenarán todos los
              archivos de este lote.
            </DialogDescription>
          </DialogHeader>

          <MisEspaciosTree
            selectedFolderId={draftFolder?.folderId ?? null}
            onSelectFolder={setDraftFolder}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFolderPickerOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={!draftFolder}
              onClick={() => {
                if (draftFolder) {
                  onSelectFolder(draftFolder);
                  setFolderPickerOpen(false);
                }
              }}
            >
              <Check className="mr-1.5 size-4" />
              Usar esta carpeta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
