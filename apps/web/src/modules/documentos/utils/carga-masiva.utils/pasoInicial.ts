import type { BulkRowItem } from "@/modules/documentos/types";

/** 1 Destino · 2 Archivos · 3 Revisión · 4 Registro */
export type BulkStep = 1 | 2 | 3 | 4;

/** Paso en el que se abre la página según cómo quedó el lote. */
export function pasoInicial({
  rows,
  isUploading,
  hayDestino,
  haySoltados,
}: {
  rows: Pick<BulkRowItem, "status">[];
  isUploading: boolean;
  /** Se llegó desde una carpeta. */
  hayDestino: boolean;
  haySoltados: boolean;
}): BulkStep {
  if (isUploading) return 4;
  if (haySoltados) return 2;
  if (rows.length === 0) return hayDestino ? 2 : 1;
  return rows.some((r) => r.status === "pending") ? 3 : 4;
}
