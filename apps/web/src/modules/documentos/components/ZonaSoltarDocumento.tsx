import { type DragEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Documento } from "@/modules/documentos/types";
import {
  documentoArrastrado,
  esArrastreDeDocumento,
} from "@/modules/documentos/utils/arrastre-documento";

const HOVER_DELAY_MS = 700;

interface ZonaSoltarDocumentoProps {
  /** Sin esto la carpeta no admite documentos arrastrados. */
  onDropDocumento?: (documento: Documento) => void;
  /** Al mantener el documento encima; sirve para abrir una rama del árbol. */
  onHover?: () => void;
  className?: string;
  children: ReactNode;
}

/** Carpeta sobre la que se puede soltar un documento para moverlo. */
export function ZonaSoltarDocumento({
  onDropDocumento,
  onHover,
  className,
  children,
}: ZonaSoltarDocumentoProps) {
  const [isOver, setIsOver] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const salir = () => {
    window.clearTimeout(timerRef.current);
    setIsOver(false);
  };

  return (
    <div
      className={cn(className, isOver && "ring-2 ring-primary")}
      onDragOver={(event: DragEvent) => {
        if (!onDropDocumento || !esArrastreDeDocumento(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (isOver) return;
        setIsOver(true);
        if (onHover) {
          timerRef.current = window.setTimeout(onHover, HOVER_DELAY_MS);
        }
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) return;
        salir();
      }}
      onDrop={(event) => {
        if (!onDropDocumento || !esArrastreDeDocumento(event)) return;
        event.preventDefault();
        salir();
        const documento = documentoArrastrado();
        if (documento) onDropDocumento(documento);
      }}
    >
      {children}
    </div>
  );
}
