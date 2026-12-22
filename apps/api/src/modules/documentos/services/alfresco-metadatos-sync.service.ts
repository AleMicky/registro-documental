import { Injectable, Logger, Optional } from '@nestjs/common';
import { AlfrescoService } from '../../../integrations/alfresco';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import type { Documento } from '../entities/documento.entity';

@Injectable()
export class AlfrescoMetadatosSyncService {
  private readonly logger = new Logger(AlfrescoMetadatosSyncService.name);

  constructor(
    private readonly alfrescoService: AlfrescoService,
    @Optional()
    private readonly parametrosService?: ParametrosRepositorioService,
  ) {}

  async syncDocumentoFicha(
    documento: Documento,
    proyecto?: { codigo?: string | null; titulo?: string | null },
  ): Promise<void> {
    if (!documento.alfrescoNodeId) return;

    const aspectName =
      (await this.parametrosService
        ?.getValor('ALFRESCO_ASPECT_DOCUMENTO', 'ende:fichaDocumental')
        .catch(() => 'ende:fichaDocumental')) ?? 'ende:fichaDocumental';

    const properties: Record<string, unknown> = {
      'ende:documentoId': documento.id,
      'ende:estado': documento.estado,
      'ende:revision': documento.revision || 'RV00',
      'ende:creadoPorApp': documento.creadoPor,
    };

    if (documento.expedienteId) {
      properties['ende:expedienteId'] = documento.expedienteId;
    }
    if (proyecto?.codigo) {
      properties['ende:codigoProyecto'] = proyecto.codigo;
    }
    if (proyecto?.titulo) {
      properties['ende:nombreProyecto'] = proyecto.titulo;
    }
    if (documento.codigo) {
      properties['ende:codigo'] = documento.codigo;
    }
    if (documento.codigoBase) {
      properties['ende:codigoBase'] = documento.codigoBase;
    }
    if (documento.codigoOrigen) {
      properties['ende:codigoOrigen'] = documento.codigoOrigen;
    }
    if (documento.tipoDocumental) {
      properties['ende:tipoDocumental'] = documento.tipoDocumental;
    }
    if (documento.especialidadCodigo) {
      properties['ende:especialidad'] = documento.especialidadCodigo;
    }
    if (documento.etapaCodigo) {
      properties['ende:etapa'] = documento.etapaCodigo;
    }
    if (documento.confidencialidad) {
      properties['ende:confidencialidad'] = documento.confidencialidad;
    }
    if (documento.fechaDocumento) {
      properties['ende:fechaDocumento'] = documento.fechaDocumento;
    }
    if (documento.fechaAprobacion) {
      properties['ende:fechaAprobacion'] =
        documento.fechaAprobacion instanceof Date
          ? documento.fechaAprobacion.toISOString()
          : documento.fechaAprobacion;
    }
    if (documento.responsable) {
      properties['ende:responsable'] = documento.responsable;
    }
    if (documento.elaboro) {
      properties['ende:elaboro'] = documento.elaboro;
    }
    if (documento.reviso?.length) {
      properties['ende:reviso'] = documento.reviso;
    }
    if (documento.aprobo) {
      properties['ende:aprobo'] = documento.aprobo;
    }
    if (documento.palabrasClave?.length) {
      properties['ende:palabrasClave'] = documento.palabrasClave;
    }
    if (documento.proyectosRelacionados?.length) {
      properties['ende:proyectosRelacionados'] =
        documento.proyectosRelacionados;
    }

    try {
      await this.alfrescoService.updateNode(documento.alfrescoNodeId, {
        aspectNames: [aspectName],
        properties,
      });
    } catch (error) {
      this.logger.warn(
        `No se pudieron sincronizar metadatos ${aspectName} en Alfresco para nodo ${documento.alfrescoNodeId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
