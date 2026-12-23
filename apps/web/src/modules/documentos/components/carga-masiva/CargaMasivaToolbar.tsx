import { Check, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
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
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
} from "@/modules/documentos/constants";
import type {
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";
import { MisEspaciosTree } from "@/modules/documentos/components/MisEspaciosTree";
import {
  NONE_VALUE,
  type CargaMasivaToolbarProps,
} from "@/modules/documentos/components/carga-masiva-toolbar/CargaMasivaToolbar.shared";
import { CargaMasivaToolbarFila1 } from "@/modules/documentos/components/carga-masiva-toolbar/CargaMasivaToolbarFila1";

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
  hasRows,
  selectedCount,
  canUndo,
  isUploading,
  onDestinationModeChange,
  onCommonExpedienteChange,
  onSelectFolder,
  onDefaultsChange,
  onApplyDefaults,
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
          <CargaMasivaToolbarFila1
            isUploading={isUploading}
            onDestinationModeChange={onDestinationModeChange}
            destinationMode={destinationMode}
            commonExpedienteId={commonExpedienteId}
            onCommonExpedienteChange={onCommonExpedienteChange}
            openExpedientes={openExpedientes}
            setDraftFolder={setDraftFolder}
            selectedFolder={selectedFolder}
            setFolderPickerOpen={setFolderPickerOpen}
            isCheckingPermissions={isCheckingPermissions}
            permissionsError={permissionsError}
            folderPermissions={folderPermissions}
            hasRows={hasRows}
            onExportCsv={onExportCsv}
            csvInputRef={csvInputRef}
            onImportCsvFile={onImportCsvFile}
            canUndo={canUndo}
            onUndo={onUndo}
          />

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
