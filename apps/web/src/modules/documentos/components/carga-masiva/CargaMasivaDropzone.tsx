import { FileSpreadsheet, FolderPlus, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CargaMasivaDropzoneProps {
  compact?: boolean;
  disabled?: boolean;
  onFilesAdded: (files: File[]) => void;
}

export function CargaMasivaDropzone({
  compact = false,
  disabled = false,
  onFilesAdded,
}: CargaMasivaDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) return;
    onFilesAdded(Array.from(fileList));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    handleFiles(e.dataTransfer.files);
  };

  if (compact) {
    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2 text-xs transition-colors",
          isDragging
            ? "border-primary bg-primary/5 text-primary"
            : "border-border/80 bg-muted/20 text-muted-foreground",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <div className="flex items-center gap-2">
          <Upload className="size-3.5 shrink-0 text-primary" />
          <span>
            Arrastra más archivos aquí para agregarlos a la grilla o usa{" "}
            <kbd className="rounded border bg-background px-1 py-0.5 font-mono text-[10px] text-foreground">
              Ctrl+V
            </kbd>{" "}
            en cualquier celda para pegar columnas desde Excel.
          </span>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          className="h-7 gap-1.5 px-2.5 text-xs"
          onClick={() => inputRef.current?.click()}
        >
          <FolderPlus className="size-3.5" />
          Agregar archivos
        </Button>

        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => {
        if (!disabled) inputRef.current?.click();
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (!disabled && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors",
        isDragging
          ? "border-primary bg-primary/5"
          : "border-border/80 bg-muted/15 hover:border-primary/50 hover:bg-muted/30",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-xl border border-border/80 bg-background text-primary shadow-2xs">
        <FileSpreadsheet className="size-6" />
      </div>

      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">
          Arrastra múltiples archivos aquí o haz clic para seleccionarlos
        </p>
        <p className="max-w-lg text-xs text-muted-foreground">
          Cada archivo creará una fila editable estilo Excel con título
          autocompletado. Podrás editar campos estándar y metadatos dinámicos,
          pegar directamente desde Excel (<span className="font-mono">Ctrl+V</span>)
          o usar <span className="font-mono">Ctrl+D</span> para rellenar hacia abajo.
        </p>
      </div>

      <Button
        type="button"
        size="sm"
        className="mt-1 h-8 gap-1.5 px-3.5 text-xs"
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          inputRef.current?.click();
        }}
      >
        <Upload className="size-3.5" />
        Seleccionar archivos
      </Button>

      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
