import type { Expediente } from "@/modules/expedientes";
import type { BulkColumnDef, BulkRowItem } from "@/modules/documentos/types";
import { getCellDisplayValue } from "@/modules/documentos/utils/carga-masiva.utils/buildBulkColumns";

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

export function escapeCsvCell(value: string): string {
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
