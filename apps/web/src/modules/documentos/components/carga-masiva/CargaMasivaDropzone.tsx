import {
  FilePlus,
  FileSpreadsheet,
  FolderUp,
  Upload,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useArchivosAdmitidos } from "../../hooks/useArchivosAdmitidos";
import {
  archivosArrastrados,
  sinArchivosDeSistema,
} from "../../utils/archivos-carpeta";

interface CargaMasivaDropzoneProps {
  /** Archivos ya agregados: la lista entera recibe lo que se suelte. */
  children?: ReactNode;
  /** Resumen del lote sobre la lista. */
  titulo?: string;
  disabled?: boolean;
  onFilesAdded: (files: File[]) => void;
}

export function CargaMasivaDropzone({
  children,
  titulo,
  disabled = false,
  onFilesAdded,
}: CargaMasivaDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const folderRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { accept, maximoMb, filtrar } = useArchivosAdmitidos();

  const addFiles = (files: File[]) => {
    if (disabled) return;
    if (files.length === 0) {
      toast.info("No se encontraron archivos para agregar.");
      return;
    }
    const admitidos = filtrar(files);
    if (admitidos.length > 0) onFilesAdded(admitidos);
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

  const alSalir = (e: React.DragEvent<HTMLDivElement>) => {
    // Pasar sobre un hijo no es salir de la zona.
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  if (children) {
    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={alSalir}
        onDrop={handleDrop}
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-colors",
          isDragging && "bg-primary/5 ring-2 ring-primary ring-inset",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tabular-nums">{titulo}</h2>
            <p className="text-[11px] text-muted-foreground">
              Arrastra más archivos o carpetas a esta lista.
            </p>
          </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            className="h-8 gap-1.5 px-3 text-xs"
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
            className="h-8 gap-1.5 px-3 text-xs"
            onClick={() => folderRef.current?.click()}
          >
            <FolderUp className="size-3.5" />
            Agregar carpeta
          </Button>
        </div>
        </div>

        {children}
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
      onDragLeave={alSalir}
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
        "m-4 flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors",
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
          Cada archivo será un documento del lote, incluidos los de las
          subcarpetas. El título y los datos que traiga el archivo se completan
          solos; el resto lo llenas en la revisión.
          {maximoMb && ` Máximo ${maximoMb} MB por archivo.`}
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
