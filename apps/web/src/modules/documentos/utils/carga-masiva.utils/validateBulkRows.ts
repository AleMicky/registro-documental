import type { CatTipoDocumental } from "@/modules/catalogos";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
} from "@/modules/documentos/constants";
import type {
  BulkColumnDef,
  BulkRowErrorsMap,
  BulkRowItem,
  CreateDocumentoPayload,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";

export function validateBulkRows({
  rows,
}: {
  rows: BulkRowItem[];
}): BulkRowErrorsMap {
  const errorsMap: BulkRowErrorsMap = {};
  const validConfids = new Set<string>(DOCUMENTO_CONFIDENCIALIDADES);

  for (const row of rows) {
    if (row.status === "success") continue;

    const rowErrors: Record<string, string> = {};

    const titulo = row.titulo.trim();
    if (!titulo) {
      rowErrors.titulo = "El título es obligatorio.";
    } else if (titulo.length > 255) {
      rowErrors.titulo = "Máximo 255 caracteres.";
    }

    if (row.descripcion.trim().length > 2000) {
      rowErrors.descripcion = "Máximo 2000 caracteres.";
    }

    if (row.confidencialidad && !validConfids.has(row.confidencialidad)) {
      rowErrors.confidencialidad = "Confidencialidad inválida.";
    }

    if (Object.keys(rowErrors).length > 0) {
      errorsMap[row.id] = rowErrors;
    }
  }

  return errorsMap;
}

export function buildCreatePayloadFromRow({
  row,
  camposVisibles,
  selectedFolder,
  defaultComment,
}: {
  row: BulkRowItem;
  camposVisibles: string[];
  selectedFolder: SelectedSpaceFolder | null;
  defaultComment: string;
}): CreateDocumentoPayload {
  // Lo que el sitio no tiene en sus metadatos no se envía.
  const pide = (clave: string) => camposVisibles.includes(clave);

  return {
    file: row.file,
    titulo: row.titulo.trim(),
    descripcion: pide("descripcion")
      ? row.descripcion.trim() || undefined
      : undefined,
    tipoDocumental: pide("tipoDocumental")
      ? row.tipoDocumental || undefined
      : undefined,
    confidencialidad: pide("confidencialidad")
      ? ((row.confidencialidad || undefined) as
          DocumentoConfidencialidad | undefined)
      : undefined,
    parentFolderId: selectedFolder?.folderId,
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
}: {
  raw: string;
  col: BulkColumnDef;
  tipos: CatTipoDocumental[];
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

  return trimmed;
}
