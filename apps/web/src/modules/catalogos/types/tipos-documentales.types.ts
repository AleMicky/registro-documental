export type DisposicionFinal = "CONSERVAR" | "ARCHIVAR" | "ELIMINAR";

export interface CatTipoDocumental {
  id: string;
  siteId: string | null;
  codigo: string;
  nombre: string;
  prefijoCodigo: string | null;
  descripcion: string | null;
  /** Otros nombres, separados por comas. */
  sinonimos: string | null;
  plazoRetencionAnios: number | null;
  disposicionFinal: DisposicionFinal | null;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTipoDocumentalPayload {
  siteId?: string | null;
  codigo: string;
  nombre: string;
  prefijoCodigo?: string;
  descripcion?: string;
  sinonimos?: string;
  plazoRetencionAnios?: number | null;
  disposicionFinal?: DisposicionFinal | null;
  activo?: boolean;
}

export interface UpdateTipoDocumentalPayload {
  nombre?: string;
  prefijoCodigo?: string;
  descripcion?: string;
  sinonimos?: string;
  plazoRetencionAnios?: number | null;
  disposicionFinal?: DisposicionFinal | null;
  activo?: boolean;
}

export interface SugerirCodigoDocumentalResponse {
  codigoSugerido: string;
  prefijo: string;
  anio: number;
}

export interface RetencionAlertaItem {
  documentoId: string;
  codigo: string | null;
  titulo: string;
  tipoDocumental: string;
  createdAt: string;
  fechaVencimiento: string;
  diasRestantes: number;
  estadoAlerta: "VENCIDO" | "PROXIMO";
  plazoRetencionAnios: number;
  disposicionFinal: DisposicionFinal | null;
}

export interface RetencionAlertasResponse {
  totalVencidos: number;
  totalProximos: number;
  items: RetencionAlertaItem[];
}

export const DISPOSICION_FINAL_LABELS: Record<DisposicionFinal, string> = {
  CONSERVAR: "Conservar permanentemente",
  ARCHIVAR: "Transferir a archivo histórico",
  ELIMINAR: "Eliminar al vencimiento",
};
