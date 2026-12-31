import type { DragEvent } from "react";
import type { Documento } from "@/modules/documentos/types";

/** Distingue un documento de la app de un archivo del equipo. */
const TIPO = "application/x-registro-documento";

// Durante el arrastre el navegador no deja leer los datos, solo su tipo.
let actual: Documento | null = null;

export const esArrastreDeDocumento = (event: DragEvent) =>
  event.dataTransfer.types.includes(TIPO);

export const documentoArrastrado = () => actual;

/** Props para que un elemento se pueda arrastrar hasta una carpeta. */
export function arrastrarDocumento(
  documento: Documento | null,
  canModify: boolean,
) {
  if (!documento || !canModify) return {};
  return {
    draggable: true,
    onDragStart: (event: DragEvent) => {
      actual = documento;
      event.dataTransfer.setData(TIPO, documento.id);
      event.dataTransfer.effectAllowed = "move";
    },
    onDragEnd: () => {
      actual = null;
    },
  };
}
