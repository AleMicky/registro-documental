import type {
  Documento,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "./index";

export type BulkRowStatus = "pending" | "uploading" | "success" | "error";

export type BulkFilterMode = "all" | "errors" | "pending" | "success";

export type BulkStandardColumnKey =
  "titulo" | "tipoDocumental" | "confidencialidad" | "descripcion";

export type BulkColumnKey = BulkStandardColumnKey;

export interface BulkRowItem {
  id: string;
  file: File;
  titulo: string;
  tipoDocumental: string;
  confidencialidad: DocumentoConfidencialidad | "";
  descripcion: string;
  status: BulkRowStatus;
  errorMessage: string | null;
  createdDocumento: Documento | null;
}

export interface BulkColumnDef {
  key: BulkColumnKey;
  label: string;
  required?: boolean;
  widthClass: string;
  kind: "text" | "select";
}

export interface BulkDefaults {
  tipoDocumental: string;
  confidencialidad: DocumentoConfidencialidad | "";
  comment: string;
  /** Metadatos comunes del lote, por clave de campo. */
  metadatos: Record<string, string>;
}

export interface CargaMasivaLocationState {
  targetFolder?: SelectedSpaceFolder | null;
}

export type BulkRowErrorsMap = Record<string, Record<string, string>>;
