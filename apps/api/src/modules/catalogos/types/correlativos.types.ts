import type { CatCorrelativoSerie } from '../entities/cat-correlativo-serie.entity';

export interface CorrelativoSerieWithCounter extends CatCorrelativoSerie {
  periodoActual: number;
  ultimoNumero: number;
  proximoNumero: number;
  proximoCodigo: string;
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

export interface CorrelativoEmitResult {
  serieId: string;
  serieNombre: string;
  codigo: string;
  numero: number;
  periodo: number;
}
