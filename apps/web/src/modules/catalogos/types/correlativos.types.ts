import type { CatTipoDocumental } from "./tipos-documentales.types";

export type CorrelativoEntidad = "DOCUMENTO" | "EXPEDIENTE";
export type CorrelativoReinicio = "ANUAL" | "CONTINUO";

export interface CatCorrelativoSerie {
  id: string;
  nombre: string;
  entidad: CorrelativoEntidad;
  tipoDocumentalId: string | null;
  tipoDocumental?: CatTipoDocumental | null;
  prefijo: string;
  formato: string;
  reinicio: CorrelativoReinicio;
  numeroInicial: number;
  autoAsignar: boolean;
  permitirManual: boolean;
  activo: boolean;
  periodoActual: number;
  ultimoNumero: number;
  proximoNumero: number;
  proximoCodigo: string;
  createdAt: string;
  updatedAt: string;
}

export interface CorrelativoPreviewResponse {
  hasSerie: boolean;
  serieId: string | null;
  serieNombre: string | null;
  formato: string | null;
  proximoCodigo: string | null;
  autoAsignar: boolean;
  permitirManual: boolean;
}

export interface PreviewCorrelativoParams {
  entidad?: CorrelativoEntidad;
  tipoDocumental?: string;
}

export interface CreateCorrelativoSeriePayload {
  nombre: string;
  entidad: CorrelativoEntidad;
  tipoDocumentalId?: string | null;
  prefijo: string;
  formato: string;
  reinicio?: CorrelativoReinicio;
  numeroInicial?: number;
  autoAsignar?: boolean;
  permitirManual?: boolean;
  activo?: boolean;
}

export interface UpdateCorrelativoSeriePayload {
  nombre?: string;
  tipoDocumentalId?: string | null;
  prefijo?: string;
  formato?: string;
  reinicio?: CorrelativoReinicio;
  numeroInicial?: number;
  autoAsignar?: boolean;
  permitirManual?: boolean;
  activo?: boolean;
}

export interface AjustarContadorCorrelativoPayload {
  ultimoNumero: number;
  periodo?: number;
}

export const CORRELATIVO_ENTIDAD_LABELS: Record<CorrelativoEntidad, string> = {
  DOCUMENTO: "Documento",
  EXPEDIENTE: "Expediente",
};

export const CORRELATIVO_REINICIO_LABELS: Record<CorrelativoReinicio, string> = {
  ANUAL: "Anual (por gestión)",
  CONTINUO: "Continuo (sin reinicio)",
};
