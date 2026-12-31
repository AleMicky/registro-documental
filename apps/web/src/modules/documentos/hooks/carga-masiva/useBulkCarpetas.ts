import { useEffect } from "react";
import { datosDeCarpeta } from "../../utils/datos-de-carpeta";
import type { ColumnaPlantilla } from "../../utils/plantilla-excel/columnas-plantilla";
import type { BulkGrid } from "./useBulkGrid";

/** Mantiene los datos que salen del nombre de las carpetas de cada archivo. */
export function useBulkCarpetas(
  { rows, setRows }: BulkGrid,
  columnas: ColumnaPlantilla[],
) {
  useEffect(() => {
    let cambio = false;
    const nuevas = rows.map((row) => {
      // Lo ya registrado o en curso no se toca.
      if (row.status === "success" || row.status === "uploading") return row;
      const deCarpeta = datosDeCarpeta(row, columnas);
      if (JSON.stringify(deCarpeta) === JSON.stringify(row.deCarpeta ?? {})) {
        return row;
      }
      cambio = true;
      return { ...row, deCarpeta };
    });
    if (cambio) setRows(nuevas);
  }, [rows, setRows, columnas]);
}
