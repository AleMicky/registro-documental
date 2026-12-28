import { useEffect } from "react";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useCampoOpcionesQuery } from "@/modules/catalogos/hooks/useCampoOpciones";
import type { BulkColumnDef } from "../../types";
import { datosDeCarpeta } from "../../utils/datos-de-carpeta";
import { columnasPlantilla } from "../../utils/plantilla-excel/columnas-plantilla";
import { useNivelesDocumento } from "../useNivelesDocumento";
import type { BulkGrid } from "./useBulkGrid";

/** Mantiene los datos que salen del nombre de las carpetas de cada archivo. */
export function useBulkCarpetas({
  grid: { rows, setRows },
  columns,
  tipos,
  siteId,
}: {
  grid: BulkGrid;
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
  siteId?: string;
}) {
  const { opciones: niveles } = useNivelesDocumento();
  const opcionesCampo = useCampoOpcionesQuery(siteId).data?.opciones;

  useEffect(() => {
    const columnas = columnasPlantilla(columns, {
      tipos,
      niveles,
      opcionesCampo: opcionesCampo ?? [],
    });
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
  }, [rows, setRows, columns, tipos, niveles, opcionesCampo]);
}
