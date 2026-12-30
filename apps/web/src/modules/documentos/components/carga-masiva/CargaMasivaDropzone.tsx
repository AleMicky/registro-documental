import {
  FilePlus,
  FileSpreadsheet,
  FolderUp,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useFormatosPermitidos } from "@/modules/catalogos/hooks/useFormatosPermitidos";
import {
  archivosArrastrados,
  sinArchivosDeSistema,
} from "../../utils/archivos-carpeta";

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
  const folderRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { accept, motivoRechazo } = useFormatosPermitidos();

  const addFiles = (files: File[]) => {
    if (disabled) return;
    const admitidos = files.filter((f) => !motivoRechazo(f.name));
    const omitidos = files.length - admitidos.length;
    if (omitidos > 0) {
      toast.error(
        `Se omitieron ${omitidos} archivo(s) con un formato no habilitado en el catálogo.`,
      );
    }
    if (admitidos.length > 0) onFilesAdded(admitidos);
    else if (omitidos === 0) toast.info("No se encontraron archivos para agregar.");
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    archivosArrastrados(e.dataTransfer).then(addFiles, () =>
      toast.error("No se pudo leer la carpeta"),
    );
  };

  const inputs = (
    // El clic de los inputs no debe llegar a la zona, que abre el selector.
    <div className="hidden" onClick={(e) => e.stopPropagation()}>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length > 0) addFiles(files);
        }}
      />
      <input
        ref={folderRef}
        type="file"
        webkitdirectory=""
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          addFiles(sinArchivosDeSistema(files));
        }}
      />
    </div>
  );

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
            Arrastra más archivos o carpetas aquí, o usa los botones.
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            className="h-7 gap-1.5 px-2.5 text-xs"
            onClick={() => inputRef.current?.click()}
          >
            <FilePlus className="size-3.5" />
            Agregar archivos
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            className="h-7 gap-1.5 px-2.5 text-xs"
            onClick={() => folderRef.current?.click()}
          >
            <FolderUp className="size-3.5" />
            Agregar carpeta
          </Button>
        </div>

        {inputs}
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
          Arrastra archivos o una carpeta aquí, o haz clic para elegir archivos
        </p>
        <p className="max-w-lg text-xs text-muted-foreground">
          Cada archivo será una fila de la grilla, incluidos los de las
          subcarpetas. El título y los datos que traiga el archivo se completan
          solos; el resto lo llenas en la revisión.
        </p>
      </div>

      <div className="mt-1 flex flex-wrap justify-center gap-2">
        <Button
          type="button"
          size="sm"
          className="h-8 gap-1.5 px-3.5 text-xs"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
        >
          <Upload className="size-3.5" />
          Seleccionar archivos
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 px-3.5 text-xs"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            folderRef.current?.click();
          }}
          // Enter sobre el botón no debe abrir además el selector de archivos.
          onKeyDown={(e) => e.stopPropagation()}
        >
          <FolderUp className="size-3.5" />
          Subir carpeta
        </Button>
      </div>

      {inputs}
    </div>
  );
}
