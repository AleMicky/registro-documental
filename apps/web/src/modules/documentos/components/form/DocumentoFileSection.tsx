import { AlertCircle, Eye, FolderOpen, Upload, X } from "lucide-react";
import { type DragEvent, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFormatosPermitidos } from "@/modules/catalogos/hooks/useFormatosPermitidos";
import type { SelectedSpaceFolder } from "../../types";
import { getFileTypeVisual } from "../../utils/file.utils";
import type { LinkedFileInfo } from "./documento-form.constants";

interface DocumentoFileSectionProps {
  isCreate: boolean;
  isSubmitting: boolean;
  selectedFile: File | null;
  fileError: string | null;
  targetFolder: SelectedSpaceFolder | null;
  linkedFile: LinkedFileInfo;
  onSelectFile: (file: File | null) => void;
  onPreview: () => void;
}

export function DocumentoFileSection({
  isCreate,
  isSubmitting,
  selectedFile,
  fileError,
  targetFolder,
  linkedFile,
  onSelectFile,
  onPreview,
}: DocumentoFileSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { accept } = useFormatosPermitidos();

  const selectedFileVisual = selectedFile
    ? getFileTypeVisual(selectedFile.name, selectedFile.type)
    : null;
  const linkedFileVisual = getFileTypeVisual(
    linkedFile.fileName,
    linkedFile.mimeType,
  );
  const LinkedIcon = linkedFileVisual.icon;

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    const dropped = event.dataTransfer.files?.[0] ?? null;
    if (dropped) {
      onSelectFile(dropped);
    }
  };

  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <div className="flex flex-row items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 font-mono text-[11px] font-semibold text-primary">
            1
          </span>
          <CardTitle className="text-xs font-semibold tracking-tight">
            {isCreate ? "Archivo digital" : "Archivo en Alfresco"}
          </CardTitle>
        </div>

        {targetFolder && (
          <div className="flex min-w-0 items-center gap-1.5 rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-800 dark:text-amber-300">
            <FolderOpen className="size-3 shrink-0" />
            <span className="max-w-[260px] truncate font-mono text-[11px]">
              {targetFolder.displayPath}
            </span>
          </div>
        )}
      </div>

      <CardContent className="p-3.5">
        {isCreate ? (
          <div className="space-y-1.5">
            <input
              ref={fileInputRef}
              id="doc-file"
              type="file"
              accept={accept}
              className="sr-only"
              disabled={isSubmitting}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                onSelectFile(file);
              }}
            />

            {!selectedFile ? (
              <div
                id="doc-file-dropzone"
                role="button"
                tabIndex={0}
                onClick={() => !isSubmitting && fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isSubmitting) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  isDragging
                    ? "border-primary bg-primary/5"
                    : fileError
                      ? "border-destructive/70 bg-destructive/[0.03]"
                      : "border-border bg-muted/15 hover:border-primary/45 hover:bg-muted/35",
                  isSubmitting && "pointer-events-none opacity-60",
                )}
              >
                <div className="flex size-9 items-center justify-center rounded-lg border border-border/80 bg-background text-primary shadow-2xs">
                  <Upload className="size-4" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-foreground">
                    Arrastra un archivo aquí o{" "}
                    <span className="text-primary underline underline-offset-2">
                      haz clic para seleccionar
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Formatos habilitados en el catálogo · Se sugerirá el
                    título automáticamente.
                  </p>
                </div>
              </div>
            ) : (
              (() => {
                const FileIcon = selectedFileVisual!.icon;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.04] px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                          selectedFileVisual!.containerClass,
                        )}
                      >
                        <FileIcon className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p
                          className="truncate text-xs font-medium text-foreground"
                          title={selectedFile.name}
                        >
                          {selectedFile.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <Badge
                            variant="outline"
                            className="h-4 px-1 font-mono text-[11px]"
                          >
                            {selectedFileVisual!.extLabel}
                          </Badge>
                          <span className="tabular-nums">
                            {formatBytes(selectedFile.size)}
                          </span>
                          {selectedFile.type && (
                            <span className="hidden truncate sm:inline">
                              · {selectedFile.type}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        disabled={isSubmitting}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Cambiar
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        disabled={isSubmitting}
                        aria-label="Quitar archivo"
                        onClick={() => {
                          onSelectFile(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = "";
                          }
                        }}
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })()
            )}

            {fileError && (
              <p className="flex items-center gap-1 text-xs font-medium text-destructive">
                <AlertCircle className="size-3" />
                {fileError}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/75 bg-muted/20 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                  linkedFileVisual.containerClass,
                )}
              >
                <LinkedIcon className="size-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="truncate text-xs font-medium text-foreground"
                    title={linkedFile.fileName ?? linkedFile.nodeId ?? ""}
                  >
                    {linkedFile.fileName ?? `Nodo ${linkedFile.nodeId}`}
                  </span>
                  {linkedFile.versionLabel && (
                    <Badge
                      variant="outline"
                      className="h-4 px-1 font-mono text-[11px]"
                    >
                      v{linkedFile.versionLabel}
                    </Badge>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                  {typeof linkedFile.sizeBytes === "number" && (
                    <span className="tabular-nums">
                      {formatBytes(linkedFile.sizeBytes)}
                    </span>
                  )}
                  {linkedFile.path && (
                    <span
                      className="max-w-[380px] truncate font-mono text-[11px]"
                      title={linkedFile.path}
                    >
                      {linkedFile.path}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {linkedFile.nodeId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={onPreview}
              >
                <Eye className="size-3.5" />
                Ver archivo
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
