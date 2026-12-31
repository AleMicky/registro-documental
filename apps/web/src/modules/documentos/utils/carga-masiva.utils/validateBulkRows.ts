import type {
  BulkColumnDef,
  BulkRowErrorsMap,
  BulkRowItem,
  CreateDocumentoPayload,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";
import { payloadDeCampos } from "@/modules/documentos/utils/campos-motor";
import { getCellDisplayValue } from "@/modules/documentos/utils/carga-masiva.utils/buildBulkColumns";
import type { ColumnaPlantilla } from "@/modules/documentos/utils/plantilla-excel/columnas-plantilla";
import { convertirValor } from "@/modules/documentos/utils/plantilla-excel/convertir-valor";

/** Filas que se suben al iniciar la carga o al reintentar las fallidas. */
export function filasARegistrar(
  rows: BulkRowItem[],
  errorsMap: BulkRowErrorsMap,
  mode: "pending" | "retry_failed",
): BulkRowItem[] {
  const estado = mode === "retry_failed" ? "error" : "pending";
  return rows.filter((row) => row.status === estado && !errorsMap[row.id]);
}

/** Valor que no está en la lista del campo o no es una fecha. */
function valorInvalido(valor: string, columna: ColumnaPlantilla): boolean {
  const { col, opciones, multiple } = columna;
  if (opciones) {
    // Sin lista (catálogo vacío) no hay contra qué comparar.
    if (opciones.length === 0) return false;
    const codigos = multiple ? valor.split(",") : [valor];
    return codigos.some(
      (c) => c.trim() && !opciones.some((o) => o.value === c.trim()),
    );
  }
  if (col.campo?.tipoControl !== "FECHA") return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return (
    Number.isNaN(fecha.getTime()) ||
    fecha.toISOString().slice(0, 10) !== valor
  );
}

export function validateBulkRows(
  rows: BulkRowItem[],
  columnas: ColumnaPlantilla[],
): BulkRowErrorsMap {
  const errorsMap: BulkRowErrorsMap = {};

  for (const row of rows) {
    if (row.status === "success") continue;

    const rowErrors: Record<string, string> = {};

    for (const columna of columnas) {
      const { col } = columna;
      const valor = getCellDisplayValue(row, col).trim();
      // Los predeterminados de la carpeta los decide su configuración.
      const revisar =
        col.key in row.metadatos ||
        col.key === "confidencialidad" ||
        // Pudo proponerse para otra carpeta, con otras opciones.
        row.deIa?.[col.key] === valor;

      if (col.required && !valor) {
        rowErrors[col.key] = `${col.label} es obligatorio.`;
      } else if (col.key === "titulo" && valor.length > 255) {
        rowErrors[col.key] = "Máximo 255 caracteres.";
      } else if (col.key === "descripcion" && valor.length > 2000) {
        rowErrors[col.key] = "Máximo 2000 caracteres.";
      } else if (valor && revisar && valorInvalido(valor, columna)) {
        rowErrors[col.key] = `«${valor}» no es un valor válido.`;
      }
    }

    if (Object.keys(rowErrors).length > 0) {
      errorsMap[row.id] = rowErrors;
    }
  }

  return errorsMap;
}

export function buildCreatePayloadFromRow({
  row,
  selectedFolder,
  columns,
}: {
  row: BulkRowItem;
  selectedFolder: SelectedSpaceFolder | null;
  columns: BulkColumnDef[];
}): CreateDocumentoPayload {
  // Solo se envía lo que la carpeta pide, es decir, lo que tiene columna.
  const valores = Object.fromEntries(
    columns.map((col) => [col.key, getCellDisplayValue(row, col).trim()]),
  );
  const campos = columns.flatMap((col) => (col.campo ? [col.campo] : []));

  return {
    file: row.file,
    titulo: row.titulo.trim(),
    descripcion: valores.descripcion || undefined,
    tipoDocumental: valores.tipoDocumental || undefined,
    confidencialidad: (valores.confidencialidad || undefined) as
      DocumentoConfidencialidad | undefined,
    parentFolderId: selectedFolder?.folderId,
    ...payloadDeCampos(campos, {
      ...valores,
      proyectosRelacionados: valores.proyectosRelacionados?.toUpperCase(),
    }),
  };
}

/** Lo que no se reconoce se conserva, para que la celda lo marque. */
export function coercePastedCellValue(
  raw: string,
  columna: ColumnaPlantilla,
): string {
  const texto = raw.trim();
  return texto ? (convertirValor(texto, columna) ?? texto) : "";
}
