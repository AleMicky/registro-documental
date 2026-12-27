import { useMemo } from "react";
import {
  CAMPO_FECHA,
  fechaDeHoy,
  useCamposDocumentoQuery,
} from "@/modules/catalogos";
import { useCarpetaMetadatosEfectivaQuery } from "@/modules/repositorio";
import type { BulkDefaults, SelectedSpaceFolder } from "../../types";
import { camposDelMotor, payloadDeCampos } from "../../utils/campos-motor";

export function useBulkMetadatos(
  defaults: BulkDefaults,
  selectedFolder: SelectedSpaceFolder | null,
) {
  const folder = selectedFolder;
  const config = useCarpetaMetadatosEfectivaQuery(
    folder?.folderId ?? null,
  ).data;
  const camposQuery = useCamposDocumentoQuery(
    true,
    true,
    "DOCUMENTO",
    folder?.siteId ?? undefined,
  );
  const visibles = config?.camposVisibles;
  const camposVisibles = useMemo(() => visibles ?? [], [visibles]);
  const campos = camposDelMotor(camposQuery.data ?? [], camposVisibles);

  // Lo elegido para el lote tiene prioridad sobre el valor de la carpeta.
  const valores: Record<string, string> = {};
  for (const campo of campos) {
    const carpeta = config?.valoresPorDefecto?.[campo.clave];
    valores[campo.clave] =
      defaults.metadatos[campo.clave] ??
      ((typeof carpeta === "string" ? carpeta : "") ||
        (campo.clave === CAMPO_FECHA ? fechaDeHoy() : ""));
  }

  const faltantes = campos
    .filter(
      (c) =>
        config?.camposObligatorios.includes(c.clave) &&
        !valores[c.clave]?.trim(),
    )
    .map((c) => c.etiqueta);

  return {
    campos,
    camposVisibles,
    valores,
    obligatorios: config?.camposObligatorios ?? [],
    siteId: folder?.siteId ?? undefined,
    faltantes,
    payload: payloadDeCampos(campos, valores),
  };
}
