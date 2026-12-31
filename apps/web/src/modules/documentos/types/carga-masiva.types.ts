import type {
  CatCampoDocumentoItem,
  DynamicCatalogOption,
} from "@/modules/catalogos";
import type { Documento, SelectedSpaceFolder } from "./index";

export type BulkRowStatus = "pending" | "uploading" | "success" | "error";

export type BulkFilterMode = "all" | "errors" | "pending" | "success";

export interface BulkRowItem {
  id: string;
  file: File;
  titulo: string;
  /** Lo editado en la fila, por clave de campo (el título va aparte). */
  metadatos: Record<string, string>;
  /** Propiedades leídas del archivo; solo rellenan lo que nadie completó. */
  delArchivo: Record<string, string>;
  /** Propuesto por la IA; ausente si aún no leyó el archivo. */
  deIa?: Record<string, string>;
  /** Carpeta cuyos campos pidió la IA al leerlo. */
  iaCarpeta?: string;
  /** La IA no pudo leer el archivo. */
  ilegible?: boolean;
  /** Carpetas de origen, de la elegida hacia adentro. */
  carpetas?: string[];
  /** Valores deducidos del nombre de esas carpetas. */
  deCarpeta?: Record<string, string>;
  status: BulkRowStatus;
  errorMessage: string | null;
  createdDocumento: Documento | null;
}

export interface BulkColumnDef {
  /** Columna estándar o clave de un campo de metadatos. */
  key: string;
  label: string;
  required?: boolean;
  kind: "text" | "select" | "campo";
  /** Solo en columnas de metadatos. */
  campo?: CatCampoDocumentoItem;
  /** Valores predeterminados de la carpeta. */
  carpeta?: Record<string, string>;
  /** Último recurso, igual que en el formulario individual. */
  relleno?: Record<string, string>;
  opciones?: Record<string, DynamicCatalogOption[]>;
  siteId?: string;
}

export interface CargaMasivaLocationState {
  targetFolder?: SelectedSpaceFolder | null;
}

export type BulkRowErrorsMap = Record<string, Record<string, string>>;
