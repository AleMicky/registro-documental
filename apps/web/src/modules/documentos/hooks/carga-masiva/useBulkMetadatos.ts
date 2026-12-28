import { useMemo } from "react";
import { useCamposDocumentoQuery } from "@/modules/catalogos";
import { useCarpetaMetadatosEfectivaQuery } from "@/modules/repositorio";
import type { SelectedSpaceFolder } from "../../types";
import { camposDelMotor } from "../../utils/campos-motor";
import { buildBulkColumns } from "../../utils/carga-masiva.utils";
import { useCatalogOptions } from "../useCatalogOptions";

/** Columnas de la grilla según los metadatos parametrizados de la carpeta. */
export function useBulkMetadatos(selectedFolder: SelectedSpaceFolder | null) {
  const siteId = selectedFolder?.siteId ?? undefined;
  const config = useCarpetaMetadatosEfectivaQuery(
    selectedFolder?.folderId ?? null,
  ).data;
  const camposQuery = useCamposDocumentoQuery(true, true, "DOCUMENTO", siteId);
  const campos = useMemo(
    () => camposDelMotor(camposQuery.data ?? [], config?.camposVisibles),
    [camposQuery.data, config?.camposVisibles],
  );
  const opciones = useCatalogOptions(
    campos.some((c) => c.tipoControl === "SELECT_CATALOGO"),
    siteId,
  );

  return useMemo(
    () => buildBulkColumns({ campos, config, opciones, siteId }),
    [campos, config, opciones, siteId],
  );
}
