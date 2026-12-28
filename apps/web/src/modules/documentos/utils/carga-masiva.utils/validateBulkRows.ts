import type { CatTipoDocumental } from "@/modules/catalogos";
import type {
  BulkColumnDef,
  BulkRowErrorsMap,
  BulkRowItem,
  CreateDocumentoPayload,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";
import { payloadDeCampos } from "@/modules/documentos/utils/campos-motor";
import {
  getCellDisplayValue,
  SIN_FECHA,
} from "@/modules/documentos/utils/carga-masiva.utils/buildBulkColumns";

/** Filas que se suben al iniciar la carga o al reintentar las fallidas. */
export function filasARegistrar(
  rows: BulkRowItem[],
  errorsMap: BulkRowErrorsMap,
  mode: "pending" | "retry_failed",
): BulkRowItem[] {
  const estado = mode === "retry_failed" ? "error" : "pending";
  return rows.filter((row) => row.status === estado && !errorsMap[row.id]);
}

export function validateBulkRows({
  rows,
  niveles,
  columns,
}: {
  rows: BulkRowItem[];
  niveles: { value: string }[];
  columns: BulkColumnDef[];
}): BulkRowErrorsMap {
  const errorsMap: BulkRowErrorsMap = {};
  const validConfids = new Set(niveles.map((n) => n.value));

  for (const row of rows) {
    if (row.status === "success") continue;

    const rowErrors: Record<string, string> = {};

    for (const col of columns) {
      const valor = getCellDisplayValue(row, col).trim();
      const sinFecha =
        col.key === "fechaDocumento" && row.metadatos[SIN_FECHA] === "true";

      if (col.required && !valor && !sinFecha) {
        rowErrors[col.key] = `${col.label} es obligatorio.`;
      } else if (col.key === "titulo" && valor.length > 255) {
        rowErrors[col.key] = "Máximo 255 caracteres.";
      } else if (col.key === "descripcion" && valor.length > 2000) {
        rowErrors[col.key] = "Máximo 2000 caracteres.";
      } else if (
        col.key === "confidencialidad" &&
        valor &&
        validConfids.size > 0 &&
        !validConfids.has(valor)
      ) {
        rowErrors[col.key] = "Confidencialidad inválida.";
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
  const sinFecha = row.metadatos[SIN_FECHA] === "true";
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
      fechaDocumento: sinFecha ? "" : valores.fechaDocumento,
    }),
    fechaNoIdentificada: sinFecha,
  };
}

export function normalizeLookup(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function coercePastedCellValue({
  raw,
  col,
  tipos,
  niveles,
}: {
  raw: string;
  col: BulkColumnDef;
  tipos: CatTipoDocumental[];
  niveles: { value: string; label: string }[];
}): unknown {
  const trimmed = raw.trim();

  if (col.key === "tipoDocumental") {
    if (!trimmed) return "";
    const norm = normalizeLookup(trimmed);
    const match = tipos.find(
      (t) =>
        normalizeLookup(t.codigo) === norm ||
        normalizeLookup(t.nombre) === norm,
    );
    return match ? match.codigo : trimmed.toUpperCase();
  }

  // Excel en español copia las fechas como dd/mm/aaaa.
  const fecha = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (col.campo?.tipoControl === "FECHA" && fecha) {
    const [, dia, mes, anio] = fecha;
    return `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
  }

  if (col.key === "confidencialidad") {
    if (!trimmed) return "";
    const norm = normalizeLookup(trimmed);
    const match = niveles.find(
      (n) =>
        normalizeLookup(n.value) === norm || normalizeLookup(n.label) === norm,
    );
    return match?.value ?? "";
  }

  return trimmed;
}
