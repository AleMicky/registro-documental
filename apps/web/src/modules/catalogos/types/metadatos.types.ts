import type { CatTipoDocumental } from "./tipos-documentales.types";

export type MetadatoTipoDato =
  | "TEXTO"
  | "TEXTAREA"
  | "NUMERO"
  | "MONEDA"
  | "FECHA"
  | "BOOLEANO"
  | "SELECCION";

export interface CatMetadatoCampo {
  id: string;
  tipoDocumentalId: string | null;
  tipoDocumental?: CatTipoDocumental | null;
  clave: string;
  etiqueta: string;
  descripcion: string | null;
  tipoDato: MetadatoTipoDato;
  opciones: string[];
  obligatorio: boolean;
  filtrable: boolean;
  visibleEnTabla: boolean;
  orden: number;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListMetadatosCamposParams {
  tipoDocumentalId?: string;
  tipoDocumentalCodigo?: string;
  soloActivos?: boolean;
  incluirGlobales?: boolean;
  soloFiltrables?: boolean;
}

export interface CreateMetadatoCampoPayload {
  tipoDocumentalId?: string | null;
  clave: string;
  etiqueta: string;
  descripcion?: string;
  tipoDato: MetadatoTipoDato;
  opciones?: string[];
  obligatorio?: boolean;
  filtrable?: boolean;
  visibleEnTabla?: boolean;
  orden?: number;
  activo?: boolean;
}

export interface UpdateMetadatoCampoPayload {
  tipoDocumentalId?: string | null;
  etiqueta?: string;
  descripcion?: string;
  tipoDato?: MetadatoTipoDato;
  opciones?: string[];
  obligatorio?: boolean;
  filtrable?: boolean;
  visibleEnTabla?: boolean;
  orden?: number;
  activo?: boolean;
}

export const METADATO_TIPO_DATO_LABELS: Record<MetadatoTipoDato, string> = {
  TEXTO: "Texto corto",
  TEXTAREA: "Texto largo",
  NUMERO: "Número",
  MONEDA: "Moneda / Monto",
  FECHA: "Fecha",
  BOOLEANO: "Sí / No",
  SELECCION: "Lista desplegable",
};

export const METADATO_TIPOS_DATO: MetadatoTipoDato[] = [
  "TEXTO",
  "TEXTAREA",
  "NUMERO",
  "MONEDA",
  "FECHA",
  "BOOLEANO",
  "SELECCION",
];
