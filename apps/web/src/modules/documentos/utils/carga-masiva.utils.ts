import type { CatTipoDocumental } from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
} from "../constants";
import type {
  BulkColumnDef,
  BulkDestinationMode,
  BulkRowErrorsMap,
  BulkRowItem,
  CreateDocumentoPayload,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "../types";

export const BULK_SOFT_WARNING_THRESHOLD = 50;

let rowCounter = 0;

export function nextBulkRowId(): string {
  rowCounter += 1;
  return `bulk-row-${Date.now()}-${rowCounter}`;
}

export function deriveTitleFromFileName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, "");
  const cleaned = withoutExt
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (cleaned || withoutExt || fileName).slice(0, 255);
}

export function buildBulkColumns({
  destinationMode,
}: {
  destinationMode: BulkDestinationMode;
}): BulkColumnDef[] {
  const standard: BulkColumnDef[] = [
    {
      key: "titulo",
      label: "Título",
      required: true,
      widthClass: "min-w-[230px] w-[240px]",
      kind: "text",
    },
    {
      key: "codigo",
      label: "Código",
      widthClass: "min-w-[140px] w-[150px]",
      kind: "text",
    },
    {
      key: "tipoDocumental",
      label: "Tipo documental",
      widthClass: "min-w-[175px] w-[185px]",
      kind: "select",
    },
    {
      key: "confidencialidad",
      label: "Confidencialidad",
      widthClass: "min-w-[135px] w-[145px]",
      kind: "select",
    },
  ];

  if (destinationMode === "per_row") {
    standard.push({
      key: "expedienteId",
      label: "Expediente",
      widthClass: "min-w-[200px] w-[210px]",
      kind: "select",
    });
  }

  standard.push({
    key: "descripcion",
    label: "Descripción",
    widthClass: "min-w-[200px] w-[220px]",
    kind: "text",
  });

  return standard;
}

export function isColumnApplicableToRow(
  _col: BulkColumnDef,
  _row: BulkRowItem,
): boolean {
  return true;
}

export function getCellDisplayValue(
  row: BulkRowItem,
  col: BulkColumnDef,
): string {
  return row[col.key] ?? "";
}

export function applyCellValueToRow(
  row: BulkRowItem,
  col: BulkColumnDef,
  value: unknown,
): BulkRowItem {
  return {
    ...row,
    [col.key]: typeof value === "string" ? value : String(value ?? ""),
    status: row.status === "error" ? "pending" : row.status,
    errorMessage: row.status === "error" ? null : row.errorMessage,
  };
}

export function validateBulkRows({
  rows,
  expedientes,
  destinationMode,
}: {
  rows: BulkRowItem[];
  expedientes: Expediente[];
  destinationMode: BulkDestinationMode;
}): BulkRowErrorsMap {
  const errorsMap: BulkRowErrorsMap = {};
  const validExpIds = new Set(expedientes.map((e) => e.id));
  const validConfids = new Set<string>(DOCUMENTO_CONFIDENCIALIDADES);

  // Detectar códigos duplicados dentro del mismo lote (excluyendo filas ya registradas con error o vacías)
  const codeCounts = new Map<string, number>();
  for (const row of rows) {
    const trimmed = row.codigo.trim().toUpperCase();
    if (trimmed) {
      codeCounts.set(trimmed, (codeCounts.get(trimmed) ?? 0) + 1);
    }
  }

  for (const row of rows) {
    if (row.status === "success") continue;

    const rowErrors: Record<string, string> = {};

    const titulo = row.titulo.trim();
    if (!titulo) {
      rowErrors.titulo = "El título es obligatorio.";
    } else if (titulo.length > 255) {
      rowErrors.titulo = "Máximo 255 caracteres.";
    }

    const codigo = row.codigo.trim();
    if (codigo.length > 80) {
      rowErrors.codigo = "Máximo 80 caracteres.";
    } else if (codigo && (codeCounts.get(codigo.toUpperCase()) ?? 0) > 1) {
      rowErrors.codigo = "Código duplicado en este lote.";
    }

    if (row.descripcion.trim().length > 2000) {
      rowErrors.descripcion = "Máximo 2000 caracteres.";
    }

    if (row.confidencialidad && !validConfids.has(row.confidencialidad)) {
      rowErrors.confidencialidad = "Confidencialidad inválida.";
    }

    if (
      destinationMode === "per_row" &&
      row.expedienteId &&
      !validExpIds.has(row.expedienteId)
    ) {
      rowErrors.expedienteId = "Expediente no disponible.";
    }

    if (Object.keys(rowErrors).length > 0) {
      errorsMap[row.id] = rowErrors;
    }
  }

  return errorsMap;
}

export function buildCreatePayloadFromRow({
  row,
  destinationMode,
  commonExpedienteId,
  selectedFolder,
  defaultComment,
}: {
  row: BulkRowItem;
  destinationMode: BulkDestinationMode;
  commonExpedienteId: string;
  selectedFolder: SelectedSpaceFolder | null;
  defaultComment: string;
}): CreateDocumentoPayload {
  let expedienteId: string | undefined;
  let parentFolderId: string | undefined;

  if (destinationMode === "expediente") {
    expedienteId = commonExpedienteId || undefined;
  } else if (destinationMode === "folder") {
    parentFolderId = selectedFolder?.folderId || undefined;
  } else {
    expedienteId = row.expedienteId || undefined;
  }

  return {
    file: row.file,
    titulo: row.titulo.trim(),
    codigo: row.codigo.trim() || undefined,
    descripcion: row.descripcion.trim() || undefined,
    tipoDocumental: row.tipoDocumental || undefined,
    confidencialidad: (row.confidencialidad || undefined) as
      | DocumentoConfidencialidad
      | undefined,
    expedienteId,
    parentFolderId,
    comment: defaultComment.trim() || undefined,
  };
}

function normalizeLookup(value: string): string {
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
  expedientes,
}: {
  raw: string;
  col: BulkColumnDef;
  tipos: CatTipoDocumental[];
  expedientes: Expediente[];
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

  if (col.key === "confidencialidad") {
    if (!trimmed) return "";
    const norm = normalizeLookup(trimmed);
    const match = DOCUMENTO_CONFIDENCIALIDADES.find(
      (c) =>
        normalizeLookup(c) === norm ||
        normalizeLookup(DOCUMENTO_CONFIDENCIALIDAD_LABELS[c]) === norm,
    );
    return match ?? "";
  }

  if (col.key === "expedienteId") {
    if (!trimmed) return "";
    const norm = normalizeLookup(trimmed);
    const match = expedientes.find(
      (exp) =>
        exp.id === trimmed ||
        normalizeLookup(exp.codigo) === norm ||
        normalizeLookup(exp.titulo) === norm ||
        normalizeLookup(`${exp.codigo} - ${exp.titulo}`) === norm ||
        normalizeLookup(`${exp.codigo} — ${exp.titulo}`) === norm,
    );
    return match ? match.id : "";
  }

  return trimmed;
}

/**
 * Parsea texto TSV/texto copiado desde Excel o Google Sheets en matriz de celdas.
 */
export function parseClipboardGrid(rawText: string): string[][] {
  const text = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const trimmedTrailing = text.endsWith("\n") ? text.slice(0, -1) : text;
  if (!trimmedTrailing) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < trimmedTrailing.length; i += 1) {
    const ch = trimmedTrailing[i];
    const next = trimmedTrailing[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"' && currentCell === "") {
      inQuotes = true;
    } else if (ch === "\t") {
      currentRow.push(currentCell);
      currentCell = "";
    } else if (ch === "\n") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  currentRow.push(currentCell);
  rows.push(currentRow);
  return rows;
}

function escapeCsvCell(value: string): string {
  if (/[",;\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportBulkRowsToCsv({
  rows,
  columns,
  expedientes,
}: {
  rows: BulkRowItem[];
  columns: BulkColumnDef[];
  expedientes: Expediente[];
}): string {
  const expCodeById = new Map(expedientes.map((e) => [e.id, e.codigo]));
  const headers = ["archivo", ...columns.map((c) => c.key)];
  const lines: string[] = [headers.map(escapeCsvCell).join(",")];

  for (const row of rows) {
    const values = [
      row.file.name,
      ...columns.map((col) => {
        if (col.key === "expedienteId") {
          return expCodeById.get(row.expedienteId) ?? "";
        }
        return getCellDisplayValue(row, col);
      }),
    ];
    lines.push(values.map(escapeCsvCell).join(","));
  }

  // BOM UTF-8 para apertura correcta en Excel con tildes y ñ
  return `\uFEFF${lines.join("\r\n")}`;
}

export function downloadTextFile(
  content: string,
  fileName: string,
  mimeType = "text/csv;charset=utf-8",
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
  if (!text) return [];

  // Detectar delimitador (Excel en español suele usar ';' en lugar de ',')
  const firstLine = text.split("\n")[0] ?? "";
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  const delimiter = semicolons > commas ? ";" : ",";

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"' && currentCell === "") {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentCell);
      currentCell = "";
    } else if (ch === "\n") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  currentRow.push(currentCell);
  rows.push(currentRow);
  return rows;
}
