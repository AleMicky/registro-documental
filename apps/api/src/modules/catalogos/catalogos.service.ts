import { Injectable } from '@nestjs/common';
import type { CorrelativoEntidad } from './entities/cat-correlativo-serie.entity';
import { CorrelativosService } from './services/correlativos.service';
import { MetadatosService } from './services/metadatos.service';
import { TiposDocumentalesService } from './services/tipos-documentales.service';
import type { CorrelativoEmitResult } from './types/correlativos.types';
import type { RetencionAlertasResponse } from './types/tipos-documentales.types';

/**
 * Fachada liviana de catálogos para consumo desde otros módulos
 * (documentos, expedientes, repositorio).
 */
@Injectable()
export class CatalogosService {
  constructor(
    private readonly tiposDocumentalesService: TiposDocumentalesService,
    private readonly metadatosService: MetadatosService,
    private readonly correlativosService: CorrelativosService,
  ) {}

  getRetencionAlertas(diasAnticipacion = 90): Promise<RetencionAlertasResponse> {
    return this.tiposDocumentalesService.getRetencionAlertas(diasAnticipacion);
  }

  validarYNormalizarMetadatos(
    tipoDocumentalCodigo: string | null | undefined,
    rawMetadatos: Record<string, unknown> | undefined,
    existingMetadatos: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> {
    return this.metadatosService.validarYNormalizarMetadatos(
      tipoDocumentalCodigo,
      rawMetadatos,
      existingMetadatos,
    );
  }

  resolverCodigoParaCreacion(params: {
    entidad: CorrelativoEntidad;
    codigoManual?: string | null;
    tipoDocumental?: string | null;
  }): Promise<{ codigo: string | null; emitido: CorrelativoEmitResult | null }> {
    return this.correlativosService.resolverCodigoParaCreacion(params);
  }
}
