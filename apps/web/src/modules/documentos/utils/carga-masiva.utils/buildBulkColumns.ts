import {
  agruparPorSeccion,
  CAMPO_FECHA,
  type CatCampoDocumentoItem,
  type DynamicCatalogOption,
  fechaDeHoy,
} from "@/modules/catalogos";
import type { CarpetaMetadatosConfigItem } from "@/modules/repositorio";
import type { BulkColumnDef, BulkRowItem } from "@/modules/documentos/types";

export const BULK_SOFT_WARNING_THRESHOLD = 50;
/** Marca de fila para "Fecha no identificada". */
export const SIN_FECHA = "fechaNoIdentificada";

export let rowCounter = 0;

export function nextBulkRowId(): string {
  rowCounter += 1;
  return `bulk-row-${Date.now()}-${rowCounter}`;
}

export function deriveTitleFromFileName(fileName: string): string {
  return (fileName.replace(/\.[^.]+$/, "") || fileName).slice(0, 255);
}

/** Mismas fuentes de valores por defecto que el formulario individual. */
function valoresDeCarpeta(
  config: CarpetaMetadatosConfigItem | null | undefined,
): Record<string, string> {
  const valores: Record<string, string> = {};
  const poner = (clave: string, valor: unknown) => {
    if (typeof valor === "string" && valor.trim() && !valores[clave]) {
      valores[clave] = valor.trim();
    }
  };
  poner("palabrasClave", config?.defaultPalabrasClave?.join(", "));
  for (const [clave, valor] of Object.entries(
    config?.valoresPorDefecto ?? {},
  )) {
    poner(clave, valor);
  }
  poner("tipoDocumental", config?.defaultTipoDocumental);
  poner("confidencialidad", config?.defaultConfidencialidad);
  poner("responsable", config?.defaultResponsable);
  return valores;
}

/** Los campos de la ficha de "Nuevo documento", como columnas y en su orden. */
export function buildBulkColumns({
  campos,
  config,
  opciones,
  siteId,
}: {
  campos: CatCampoDocumentoItem[];
  config: CarpetaMetadatosConfigItem | null | undefined;
  opciones: Record<string, DynamicCatalogOption[]>;
  siteId?: string;
}): BulkColumnDef[] {
  const visibles = new Set(config?.camposVisibles ?? []);
  const obligatorios = new Set(config?.camposObligatorios ?? []);
  const carpeta = valoresDeCarpeta(config);
  const relleno = {
    confidencialidad: "INTERNA",
    [CAMPO_FECHA]: fechaDeHoy(),
  };
  const comun = { carpeta, relleno, opciones, siteId };

  const ficha: BulkColumnDef[] = [
    {
      key: "tipoDocumental",
      label: "Tipo documental",
      widthClass: "min-w-[175px] w-[185px]",
      kind: "select",
    },
    {
      key: "confidencialidad",
      label: "Nivel de confidencialidad",
      widthClass: "min-w-[180px] w-[190px]",
      kind: "select",
    },
    {
      key: "descripcion",
      label: "Descripción / Resumen",
      widthClass: "min-w-[200px] w-[220px]",
      kind: "text",
    },
  ];

  return [
    {
      key: "titulo",
      label: "Título documental",
      required: true,
      widthClass: "min-w-[230px] w-[240px]",
      kind: "text",
    },
    ...ficha
      .filter((col) => visibles.has(col.key))
      .map((col) => ({
        ...col,
        ...comun,
        required: obligatorios.has(col.key),
      })),
    ...agruparPorSeccion(campos)
      .flatMap((grupo) => grupo.items)
      .map((campo): BulkColumnDef => ({
        ...comun,
        key: campo.clave,
        label: campo.etiqueta,
        required: obligatorios.has(campo.clave) || campo.obligatorioPorDefecto,
        widthClass:
          campo.clave === CAMPO_FECHA
            ? "min-w-[250px] w-[260px]"
            : "min-w-[180px] w-[190px]",
        kind: "campo",
        campo,
      })),
  ];
}

export function isColumnApplicableToRow(
  _col: BulkColumnDef,
  _row: BulkRowItem,
): boolean {
  return true;
}

/** Prioridad: lo editado, la carpeta, el archivo y por último el relleno. */
export function getCellDisplayValue(
  row: BulkRowItem,
  col: BulkColumnDef,
): string {
  if (col.key === "titulo") return row.titulo;
  return (
    row.metadatos[col.key] ??
    col.carpeta?.[col.key] ??
    row.delArchivo[col.key] ??
    col.relleno?.[col.key] ??
    ""
  );
}

export function applyCellValueToRow(
  row: BulkRowItem,
  col: BulkColumnDef,
  value: unknown,
): BulkRowItem {
  const texto = typeof value === "string" ? value : String(value ?? "");
  return {
    ...row,
    ...(col.key === "titulo"
      ? { titulo: texto }
      : { metadatos: { ...row.metadatos, [col.key]: texto } }),
    status: row.status === "error" ? "pending" : row.status,
    errorMessage: row.status === "error" ? null : row.errorMessage,
  };
}
