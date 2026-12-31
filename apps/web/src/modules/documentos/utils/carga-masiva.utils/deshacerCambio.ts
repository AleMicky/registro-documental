import type { BulkRowItem } from "@/modules/documentos/types";

export interface CambioDeLote {
  /** Lo que se hizo, para el botón de deshacer. */
  texto: string;
  antes: BulkRowItem[];
  despues: BulkRowItem[];
}

function restaurar(
  actual: BulkRowItem,
  antes: BulkRowItem,
  despues: BulkRowItem,
): BulkRowItem {
  if (antes === despues || actual.status === "success") return actual;
  const metadatos = { ...actual.metadatos };
  for (const key of Object.keys(despues.metadatos)) {
    const previo = antes.metadatos[key];
    const nuevo = despues.metadatos[key];
    // Lo editado después de este cambio se respeta.
    if (previo === nuevo || metadatos[key] !== nuevo) continue;
    if (previo === undefined) delete metadatos[key];
    else metadatos[key] = previo;
  }
  const mismoEstado = actual.status === despues.status;
  return {
    ...actual,
    metadatos,
    titulo: actual.titulo === despues.titulo ? antes.titulo : actual.titulo,
    status: mismoEstado ? antes.status : actual.status,
    errorMessage: mismoEstado ? antes.errorMessage : actual.errorMessage,
  };
}

/** Revierte solo lo que hizo el cambio: valores puestos y filas quitadas. */
export function deshacerCambio(
  actuales: BulkRowItem[],
  { antes, despues }: CambioDeLote,
): BulkRowItem[] {
  const porId = new Map(actuales.map((r) => [r.id, r]));
  const despuesPorId = new Map(despues.map((r) => [r.id, r]));
  const idsAntes = new Set(antes.map((r) => r.id));

  const previas = antes.flatMap((fila) => {
    const quedo = despuesPorId.get(fila.id);
    if (!quedo) return [fila];
    const actual = porId.get(fila.id);
    return actual ? [restaurar(actual, fila, quedo)] : [];
  });
  return [...previas, ...actuales.filter((r) => !idsAntes.has(r.id))];
}
