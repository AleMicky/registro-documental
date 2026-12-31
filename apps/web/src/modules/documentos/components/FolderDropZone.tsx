import { Upload } from "lucide-react";
import { type DragEvent, type ReactNode, useState } from "react";
import { toast } from "@/lib/toast";
import { archivosArrastrados } from "@/modules/documentos/utils/archivos-carpeta";

interface FolderDropZoneProps {
  enabled: boolean;
  folderName: string;
  onDropFiles: (files: File[]) => void;
  children: ReactNode;
}

const hasFiles = (event: DragEvent) =>
  event.dataTransfer.types.includes("Files");

export function FolderDropZone({
  enabled,
  folderName,
  onDropFiles,
  children,
}: FolderDropZoneProps) {
  const [isOver, setIsOver] = useState(false);

  return (
    <div
      className="relative min-h-full"
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        // Evita que el navegador abra el archivo aunque no haya permiso.
        event.preventDefault();
        event.dataTransfer.dropEffect = enabled ? "copy" : "none";
        setIsOver(enabled);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) return;
        setIsOver(false);
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setIsOver(false);
        if (!enabled) return;
        archivosArrastrados(event.dataTransfer).then(onDropFiles, () =>
          toast.error("No se pudo leer la carpeta"),
        );
      }}
    >
      {children}
      {isOver && (
        <div className="pointer-events-none absolute inset-2 z-10 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary bg-background/90 px-4 text-center">
          <Upload className="size-6 text-primary" />
          <p className="text-sm font-medium text-foreground">
            Suelta para subir a «{folderName}»
          </p>
          <p className="text-xs text-muted-foreground">
            Con varios archivos o una carpeta se abre la carga masiva.
          </p>
        </div>
      )}
    </div>
  );
}
