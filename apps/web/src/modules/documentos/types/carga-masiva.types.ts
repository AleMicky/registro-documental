import type { CatMetadatoCampo } from "@/modules/catalogos";
import type {
  Documento,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "./index";

export type BulkRowStatus = "pending" | "uploading" | "success" | "error";

export type BulkDestinationMode = "expediente" | "folder" | "per_row";

export type BulkFilterMode = "all" | "errors" | "pending" | "success";

export type BulkStandardColumnKey =
  | "titulo"
  | "codigo"
  | "tipoDocumental"
  | "confidencialidad"
  | "expedienteId"
  | "descripcion";

export type BulkColumnKey = BulkStandardColumnKey | `meta:${string}`;

export interface BulkRowItem {
  id: string;
  file: File;
  titulo: string;
  codigo: string;
  tipoDocumental: string;
  confidencialidad: DocumentoConfidencialidad | "";
  expedienteId: string;
  descripcion: string;
  metadatos: Record<string, unknown>;
  status: BulkRowStatus;
  errorMessage: string | null;
  createdDocumento: Documento | null;
}

export interface BulkColumnDef {
  key: BulkColumnKey;
  label: string;
  required?: boolean;
  widthClass: string;
  kind: "text" | "select" | "meta";
  metaCampo?: CatMetadatoCampo;
  /**
   * `null` indica que aplica a todas las filas (campo global o estándar).
   * Un Set indica los códigos de tipo documental para los cuales aplica este metadato.
   */
  applicableTipoCodes: Set<string> | null;
}

export interface BulkDefaults {
  tipoDocumental: string;
  confidencialidad: DocumentoConfidencialidad | "";
  comment: string;
}

export interface CargaMasivaLocationState {
  targetFolder?: SelectedSpaceFolder | null;
  expedienteId?: string | null;
}

export type BulkRowErrorsMap = Record<string, Record<string, string>>;
