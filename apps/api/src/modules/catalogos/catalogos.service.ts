import { Injectable } from '@nestjs/common';
import { TiposDocumentalesService } from './services/tipos-documentales.service';
import type { RetencionAlertasResponse } from './types/tipos-documentales.types';

/**
 * Fachada liviana de catálogos para consumo desde otros módulos.
 */
@Injectable()
export class CatalogosService {
  constructor(
    private readonly tiposDocumentalesService: TiposDocumentalesService,
  ) {}

  getRetencionAlertas(diasAnticipacion = 90): Promise<RetencionAlertasResponse> {
    return this.tiposDocumentalesService.getRetencionAlertas(diasAnticipacion);
  }
}
