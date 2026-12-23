import type { CatTipoDocumental } from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
} from "@/modules/documentos/constants";
import type {
  BulkColumnDef,
  BulkDestinationMode,
  BulkRowErrorsMap,
  BulkRowItem,
  CreateDocumentoPayload,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";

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
      DocumentoConfidencialidad | undefined,
    expedienteId,
    parentFolderId,
    comment: defaultComment.trim() || undefined,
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
