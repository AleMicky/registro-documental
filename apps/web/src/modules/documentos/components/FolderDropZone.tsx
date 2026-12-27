import { Upload } from "lucide-react";
import { type DragEvent, type ReactNode, useState } from "react";
import { toast } from "@/lib/toast";

interface FolderDropZoneProps {
  enabled: boolean;
  folderName: string;
  onDropFile: (file: File) => void;
  children: ReactNode;
}

const hasFiles = (event: DragEvent) =>
  event.dataTransfer.types.includes("Files");

export function FolderDropZone({
  enabled,
  folderName,
  onDropFile,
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
        const { files } = event.dataTransfer;
        if (files.length > 1) {
          toast.error(
            "Suelta un solo archivo",
            "Para varios archivos usa «Carga masiva».",
          );
          return;
        }
        if (files[0]) onDropFile(files[0]);
      }}
    >
      {children}
      {isOver && (
        <div className="pointer-events-none absolute inset-2 z-10 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary bg-background/90 px-4 text-center">
          <Upload className="size-6 text-primary" />
          <p className="text-sm font-medium text-foreground">
            Suelta para subir a «{folderName}»
          </p>
        </div>
      )}
    </div>
  );
}
