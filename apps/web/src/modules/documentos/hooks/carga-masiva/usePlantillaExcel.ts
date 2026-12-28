import { useIsFetching } from "@tanstack/react-query";
import { useState } from "react";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useCampoOpcionesQuery } from "@/modules/catalogos/hooks/useCampoOpciones";
import { toast } from "@/lib/toast";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import type { BulkColumnDef } from "../../types";
import { validateBulkRows } from "../../utils/carga-masiva.utils";
import { observacionFila } from "../../utils/carga-masiva.utils/observacionFila";
import { columnasPlantilla } from "../../utils/plantilla-excel/columnas-plantilla";
import { generarPlantilla } from "../../utils/plantilla-excel/generar-plantilla";
import { leerPlantilla } from "../../utils/plantilla-excel/leer-plantilla";
import { useNivelesDocumento } from "../useNivelesDocumento";

/** Descarga de la plantilla e importación del Excel llenado. */
export function usePlantillaExcel(
  columns: BulkColumnDef[],
  tipos: CatTipoDocumental[],
) {
  const siteId = useCargaMasivaStore((s) => s.selectedFolder?.siteId);
  const { opciones: niveles } = useNivelesDocumento();
  const opcionesQuery = useCampoOpcionesQuery(siteId ?? undefined);
  // Con catálogos a medio cargar la plantilla saldría incompleta.
  const cargando = useIsFetching() > 0;
  const [ocupado, setOcupado] = useState(false);
  const [avisos, setAvisos] = useState<string[]>([]);

  const columnas = () =>
    columnasPlantilla(columns, {
      tipos,
      niveles,
      opcionesCampo: opcionesQuery.data?.opciones ?? [],
    });

  const ejecutar = async (tarea: () => Promise<void>, titulo: string) => {
    setOcupado(true);
    try {
      await tarea();
    } catch (error) {
      toast.error(titulo, error instanceof Error ? error.message : undefined);
    } finally {
      setOcupado(false);
    }
  };

  const descargar = () =>
    ejecutar(async () => {
      const { rows } = useCargaMasivaStore.getState();
      const errores = validateBulkRows({ rows, columns, niveles });
      const blob = await generarPlantilla(
        rows,
        columnas(),
        rows.map((r) => observacionFila(columns, errores[r.id])),
      );
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "carga-masiva.xlsx";
      enlace.click();
      URL.revokeObjectURL(url);
    }, "No se pudo generar la plantilla");

  const importar = (archivo: File) =>
    ejecutar(async () => {
      setAvisos([]);
      const resultado = await leerPlantilla(
        archivo,
        useCargaMasivaStore.getState().rows,
        columnas(),
      );
      setAvisos(resultado.avisos);
      if (resultado.filas === 0) {
        toast.warning("El Excel no tiene filas de esta carga");
        return;
      }
      useCargaMasivaStore.setState({ rows: resultado.rows });
      toast.success(`Se importaron ${resultado.filas} fila(s) del Excel.`);
      // Con avisos se queda aquí para que se lean antes de revisar.
      if (resultado.avisos.length === 0) {
        useCargaMasivaStore.setState({ modo: "pantalla" });
      }
    }, "No se pudo leer el Excel");

  return {
    descargar,
    importar,
    avisos,
    ocupado: ocupado || cargando || opcionesQuery.isLoading,
  };
}
