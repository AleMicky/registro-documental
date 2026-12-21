import type { DisposicionFinal } from '../entities/cat-tipo-documental.entity';

export interface SugerirCodigoResponse {
  codigoSugerido: string;
  prefijo: string;
  anio: number;
}

export interface RetencionAlertaItem {
  documentoId: string;
  codigo: string | null;
  titulo: string;
  area: string | null;
  tipoDocumental: string;
  createdAt: string;
  fechaVencimiento: string;
  diasRestantes: number;
  estadoAlerta: 'VENCIDO' | 'PROXIMO';
  plazoRetencionAnios: number;
  disposicionFinal: DisposicionFinal | null;
}

export interface RetencionAlertasResponse {
  totalVencidos: number;
  totalProximos: number;
  items: RetencionAlertaItem[];
}
