import { useState } from "react";
import type { BulkRowErrorsMap, BulkRowItem } from "../../types";
import { filasARegistrar } from "../../utils/carga-masiva.utils";

type Tanda = "pending" | "retry_failed";

/** Qué filas entran en la próxima tanda y si espera la confirmación. */
export function useBulkRegistro(
  rows: BulkRowItem[],
  errorsMap: BulkRowErrorsMap,
) {
  const [porConfirmar, setPorConfirmar] = useState<Tanda | null>(null);
  const pendientes = filasARegistrar(rows, errorsMap, "pending");
  const fallidas = filasARegistrar(rows, errorsMap, "retry_failed");
  // Primero lo nuevo; si solo queda lo que falló, se reintenta.
  const tanda: Tanda =
    porConfirmar ??
    (pendientes.length === 0 && fallidas.length > 0
      ? "retry_failed"
      : "pending");

  return {
    porConfirmar,
    setPorConfirmar,
    tanda,
    listas: tanda === "pending" ? pendientes : fallidas,
  };
}
