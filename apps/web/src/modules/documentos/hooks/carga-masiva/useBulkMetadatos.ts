import { useMemo } from "react";
import {
  useCampoOpcionesQuery,
  useCamposDocumentoQuery,
  useNivelesConfidencialidadQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";
import { useCarpetaMetadatosEfectivaQuery } from "@/modules/repositorio";
import type { SelectedSpaceFolder } from "../../types";
import { camposDelMotor } from "../../utils/campos-motor";
import { buildBulkColumns } from "../../utils/carga-masiva.utils";
import { columnasPlantilla } from "../../utils/plantilla-excel/columnas-plantilla";
import { useCatalogOptions } from "../useCatalogOptions";
import { useNivelesDocumento } from "../useNivelesDocumento";

/** Columnas del lote según los metadatos parametrizados de la carpeta. */
export function useBulkMetadatos(selectedFolder: SelectedSpaceFolder | null) {
  const siteId = selectedFolder?.siteId ?? undefined;
  const configQuery = useCarpetaMetadatosEfectivaQuery(
    selectedFolder?.folderId ?? null,
  );
  const camposQuery = useCamposDocumentoQuery(true, true, "DOCUMENTO", siteId);
  const tiposQuery = useTiposDocumentalesQuery(true, true, siteId);
  const opcionesQuery = useCampoOpcionesQuery(siteId);
  const nivelesQuery = useNivelesConfidencialidadQuery(false);
  const { opciones: niveles } = useNivelesDocumento();

  const config = configQuery.data;
  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const campos = useMemo(
    () => camposDelMotor(camposQuery.data ?? [], config?.camposVisibles),
    [camposQuery.data, config?.camposVisibles],
  );
  const opciones = useCatalogOptions(
    campos.some((c) => c.tipoControl === "SELECT_CATALOGO"),
    siteId,
  );

  const columns = useMemo(
    () => buildBulkColumns({ campos, config, opciones, siteId }),
    [campos, config, opciones, siteId],
  );
  /** Las mismas columnas con sus listas de valores admitidos. */
  const columnas = useMemo(
    () =>
      columnasPlantilla(columns, {
        tipos,
        niveles,
        opcionesCampo: opcionesQuery.data?.opciones ?? [],
      }),
    [columns, tipos, niveles, opcionesQuery.data],
  );

  // Sin todo esto no se sabe qué es obligatorio ni qué valores valen.
  const faltantes = [
    configQuery,
    camposQuery,
    tiposQuery,
    opcionesQuery,
    nivelesQuery,
  ].filter((q) => q.data === undefined);
  const fallo = faltantes.find((q) => q.isError && !q.isFetching);
  const metadatosReason =
    !selectedFolder || faltantes.length === 0
      ? null
      : fallo
        ? "No se pudieron cargar los campos de la carpeta"
        : "Cargando los campos de la carpeta...";

  return {
    columns,
    columnas,
    tipos,
    metadatosReason,
    metadatosError: selectedFolder && fallo ? fallo.error : null,
    reintentarMetadatos: () => {
      for (const q of faltantes) void q.refetch();
    },
  };
}
