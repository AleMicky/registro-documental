import type { CatMetadatoCampo, CatTipoDocumental } from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
} from "../constants";
import type {
  BulkColumnDef,
  BulkColumnKey,
  BulkDestinationMode,
  BulkRowErrorsMap,
  BulkRowItem,
  CreateDocumentoPayload,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "../types";
import {
  dedupeMetadatosCampos,
  validateDynamicMetadatos,
} from "./metadatos.utils";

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

export function isMetaColumnKey(key: BulkColumnKey): key is `meta:${string}` {
  return key.startsWith("meta:");
}

export function extractMetaClave(key: `meta:${string}`): string {
  return key.slice(5);
}

export function getRowApplicableCampos(
  tipoDocumentalCodigo: string,
  allCampos: CatMetadatoCampo[],
  tipos: CatTipoDocumental[],
): CatMetadatoCampo[] {
  const matchedTipo = tipoDocumentalCodigo
    ? tipos.find((t) => t.codigo === tipoDocumentalCodigo)
    : undefined;

  const filtered = allCampos.filter((campo) => {
    if (!campo.activo) return false;
    if (campo.tipoDocumentalId === null) return true;
    return matchedTipo ? campo.tipoDocumentalId === matchedTipo.id : false;
  });

  return dedupeMetadatosCampos(filtered).sort((a, b) => a.orden - b.orden);
}

export function buildBulkColumns({
  destinationMode,
  rows,
  defaultTipoDocumental,
  allCampos,
  tipos,
  showMetadatos,
}: {
  destinationMode: BulkDestinationMode;
  rows: BulkRowItem[];
  defaultTipoDocumental: string;
  allCampos: CatMetadatoCampo[];
  tipos: CatTipoDocumental[];
  showMetadatos: boolean;
}): BulkColumnDef[] {
  const standard: BulkColumnDef[] = [
    {
      key: "titulo",
      label: "Título",
      required: true,
      widthClass: "min-w-[230px] w-[240px]",
      kind: "text",
      applicableTipoCodes: null,
    },
    {
      key: "codigo",
      label: "Código",
      widthClass: "min-w-[140px] w-[150px]",
      kind: "text",
      applicableTipoCodes: null,
    },
    {
      key: "tipoDocumental",
      label: "Tipo documental",
      widthClass: "min-w-[175px] w-[185px]",
      kind: "select",
      applicableTipoCodes: null,
    },
    {
      key: "confidencialidad",
      label: "Confidencialidad",
      widthClass: "min-w-[135px] w-[145px]",
      kind: "select",
      applicableTipoCodes: null,
    },
  ];

  if (destinationMode === "per_row") {
    standard.push({
      key: "expedienteId",
      label: "Expediente",
      widthClass: "min-w-[200px] w-[210px]",
      kind: "select",
      applicableTipoCodes: null,
    });
  }

  standard.push({
    key: "descripcion",
    label: "Descripción",
    widthClass: "min-w-[200px] w-[220px]",
    kind: "text",
    applicableTipoCodes: null,
  });

  if (!showMetadatos || allCampos.length === 0) {
    return standard;
  }

  const tipoCodeById = new Map(tipos.map((t) => [t.id, t.codigo]));
  const activeTipoCodes = new Set<string>();
  if (defaultTipoDocumental) activeTipoCodes.add(defaultTipoDocumental);
  for (const row of rows) {
    if (row.tipoDocumental) activeTipoCodes.add(row.tipoDocumental);
  }

  const byClave = new Map<
    string,
    { campo: CatMetadatoCampo; isGlobal: boolean; tipoCodes: Set<string> }
  >();

  for (const campo of allCampos) {
    if (!campo.activo) continue;
    const isGlobal = campo.tipoDocumentalId === null;
    const tipoCode = campo.tipoDocumentalId
      ? tipoCodeById.get(campo.tipoDocumentalId)
      : undefined;

    if (!isGlobal && (!tipoCode || !activeTipoCodes.has(tipoCode))) {
      continue;
    }

    const existing = byClave.get(campo.clave);
    if (!existing) {
      const tipoCodes = new Set<string>();
      if (tipoCode) tipoCodes.add(tipoCode);
      byClave.set(campo.clave, { campo, isGlobal, tipoCodes });
    } else {
      if (isGlobal) existing.isGlobal = true;
      if (tipoCode) existing.tipoCodes.add(tipoCode);
      if (campo.orden < existing.campo.orden) {
        existing.campo = campo;
      }
    }
  }

  const metaCols: BulkColumnDef[] = Array.from(byClave.values())
    .sort((a, b) => a.campo.orden - b.campo.orden)
    .map(({ campo, isGlobal, tipoCodes }) => ({
      key: `meta:${campo.clave}` as BulkColumnKey,
      label: campo.etiqueta,
      required: campo.obligatorio,
      widthClass:
        campo.tipoDato === "BOOLEANO"
          ? "min-w-[96px] w-[104px]"
          : campo.tipoDato === "FECHA"
            ? "min-w-[140px] w-[148px]"
            : campo.tipoDato === "NUMERO" || campo.tipoDato === "MONEDA"
              ? "min-w-[125px] w-[135px]"
              : "min-w-[165px] w-[175px]",
      kind: "meta",
      metaCampo: campo,
      applicableTipoCodes: isGlobal ? null : tipoCodes,
    }));

  return [...standard, ...metaCols];
}

export function isColumnApplicableToRow(
  col: BulkColumnDef,
  row: BulkRowItem,
): boolean {
  if (col.applicableTipoCodes === null) return true;
  if (!row.tipoDocumental) return false;
  return col.applicableTipoCodes.has(row.tipoDocumental);
}

export function getCellDisplayValue(
  row: BulkRowItem,
  col: BulkColumnDef,
): string {
  if (isMetaColumnKey(col.key)) {
    const clave = extractMetaClave(col.key);
    const val = row.metadatos[clave];
    if (val === undefined || val === null) return "";
    if (typeof val === "boolean") return val ? "true" : "false";
    return String(val);
  }
  return row[col.key] ?? "";
}

export function applyCellValueToRow(
  row: BulkRowItem,
  col: BulkColumnDef,
  value: unknown,
): BulkRowItem {
  if (isMetaColumnKey(col.key)) {
    const clave = extractMetaClave(col.key);
    return {
      ...row,
      metadatos: {
        ...row.metadatos,
        [clave]: value,
      },
      status: row.status === "error" ? "pending" : row.status,
      errorMessage: row.status === "error" ? null : row.errorMessage,
    };
  }

  return {
    ...row,
    [col.key]: typeof value === "string" ? value : String(value ?? ""),
    status: row.status === "error" ? "pending" : row.status,
    errorMessage: row.status === "error" ? null : row.errorMessage,
  };
}

export function validateBulkRows({
  rows,
  allCampos,
  tipos,
  expedientes,
  destinationMode,
}: {
  rows: BulkRowItem[];
  allCampos: CatMetadatoCampo[];
  tipos: CatTipoDocumental[];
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

    const applicableCampos = getRowApplicableCampos(
      row.tipoDocumental,
      allCampos,
      tipos,
    );
    if (applicableCampos.length > 0) {
      const metaRes = validateDynamicMetadatos(applicableCampos, row.metadatos);
      for (const [clave, message] of Object.entries(metaRes.errors)) {
        rowErrors[`meta:${clave}`] = message;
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
  destinationMode,
  commonExpedienteId,
  selectedFolder,
  defaultComment,
  allCampos,
  tipos,
}: {
  row: BulkRowItem;
  destinationMode: BulkDestinationMode;
  commonExpedienteId: string;
  selectedFolder: SelectedSpaceFolder | null;
  defaultComment: string;
  allCampos: CatMetadatoCampo[];
  tipos: CatTipoDocumental[];
}): CreateDocumentoPayload {
  const applicableCampos = getRowApplicableCampos(
    row.tipoDocumental,
    allCampos,
    tipos,
  );
  const metaValidation = validateDynamicMetadatos(
    applicableCampos,
    row.metadatos,
  );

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
    metadatos:
      Object.keys(metaValidation.normalized).length > 0
        ? metaValidation.normalized
        : undefined,
  };
}

function normalizeLookup(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function parseFlexibleDate(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return trimmed;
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

  if (col.kind === "meta" && col.metaCampo) {
    switch (col.metaCampo.tipoDato) {
      case "BOOLEANO": {
        if (!trimmed) return "";
        const norm = normalizeLookup(trimmed);
        if (["si", "yes", "true", "1", "x"].includes(norm)) return true;
        if (["no", "false", "0"].includes(norm)) return false;
        return trimmed;
      }
      case "FECHA":
        return parseFlexibleDate(trimmed);
      case "NUMERO":
      case "MONEDA": {
        if (!trimmed) return "";
        // Limpiar símbolos de moneda y espacios; mantener signo y decimal
        const cleaned = trimmed.replace(/[^\d.,-]/g, "");
        if (cleaned.includes(",") && cleaned.includes(".")) {
          // Si el último separador es coma (ej. 1.250,50), quitar puntos y convertir coma
          return cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")
            ? cleaned.replace(/\./g, "").replace(",", ".")
            : cleaned.replace(/,/g, "");
        }
        return cleaned.replace(",", ".");
      }
      case "SELECCION": {
        if (!trimmed) return "";
        const norm = normalizeLookup(trimmed);
        const match = col.metaCampo.opciones.find(
          (opt) => normalizeLookup(opt) === norm,
        );
        return match ?? trimmed;
      }
      default:
        return trimmed;
    }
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
