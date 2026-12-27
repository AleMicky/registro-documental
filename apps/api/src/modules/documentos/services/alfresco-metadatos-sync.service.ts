import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { Documento } from '../entities/documento.entity';

const lista = (valores?: string[] | null) => (valores?.length ? valores : null);

@Injectable()
export class AlfrescoMetadatosSyncService {
  private readonly logger = new Logger(AlfrescoMetadatosSyncService.name);

  constructor(
    private readonly alfrescoService: AlfrescoService,
    @Optional()
    private readonly parametrosService?: ParametrosRepositorioService,
    @Optional()
    private readonly camposDocumentoService?: CamposDocumentoService,
    @Optional()
    @InjectRepository(Documento)
    private readonly documentoRepo?: Repository<Documento>,
  ) {}

  /** Devuelve false si Alfresco rechazó la ficha. */
  async syncDocumentoFicha(
    documento: Documento,
    proyecto?: { codigo?: string | null; titulo?: string | null },
  ): Promise<boolean> {
    if (!documento.alfrescoNodeId) return false;

    const aspectName =
      (await this.parametrosService
        ?.getValor('ALFRESCO_ASPECT_DOCUMENTO', 'ende:fichaDocumental')
        .catch(() => 'ende:fichaDocumental')) ?? 'ende:fichaDocumental';

    // Un valor vacío se envía como null para que Alfresco borre el anterior.
    const properties: Record<string, unknown> = {
      'ende:documentoId': documento.id,
      'ende:estado': documento.estado,
      'ende:revision': documento.revision,
      'ende:creadoPorApp': documento.creadoPor,
      'ende:expedienteId': documento.expedienteId || null,
      'ende:codigo': documento.codigo || null,
      'ende:codigoBase': documento.codigoBase || null,
      'ende:codigoOrigen': documento.codigoOrigen || null,
      'ende:tipoDocumental': documento.tipoDocumental || null,
      'ende:especialidad': documento.especialidadCodigo || null,
      'ende:etapa': documento.etapaCodigo || null,
      'ende:confidencialidad': documento.confidencialidad || null,
      'ende:fechaDocumento': documento.fechaDocumento || null,
      'ende:responsable': documento.responsable || null,
      'ende:elaboro': documento.elaboro || null,
      'ende:aprobo': documento.aprobo || null,
      'ende:evidenciaAprobacion': documento.evidenciaAprobacion || null,
      'ende:fechaNoIdentificada': documento.fechaNoIdentificada ?? false,
      'ende:fechaAprobacion':
        documento.fechaAprobacion instanceof Date
          ? documento.fechaAprobacion.toISOString()
          : documento.fechaAprobacion || null,
      'ende:reviso': lista(documento.reviso),
      'ende:palabrasClave': lista(documento.palabrasClave),
      'ende:proyectosRelacionados': lista(documento.proyectosRelacionados),
    };

    // Si hay proyecto pero no se recibieron sus datos, no se tocan.
    if (!documento.expedienteId || proyecto?.codigo) {
      properties['ende:codigoProyecto'] = proyecto?.codigo || null;
    }
    if (!documento.expedienteId || proyecto?.titulo) {
      properties['ende:nombreProyecto'] = proyecto?.titulo || null;
    }

    const aspectNames = [aspectName];
    const hasExtraSynced = await this.appendDynamicProperties(
      documento.metadatosExtra,
      properties,
    );
    if (hasExtraSynced) {
      const dynamicAspect =
        (await this.parametrosService
          ?.getValor(
            'ALFRESCO_CMM_ASPECT_DOCUMENTO',
            'endedin:metadatosExtraDocumento',
          )
          .catch(() => 'endedin:metadatosExtraDocumento')) ??
        'endedin:metadatosExtraDocumento';
      if (!aspectNames.includes(dynamicAspect)) {
        aspectNames.push(dynamicAspect);
      }
    }

    try {
      // Alfresco reemplaza la lista completa de aspectos: hay que conservarla.
      const nodo = await this.alfrescoService.getNode(documento.alfrescoNodeId);
      await this.alfrescoService.updateNode(documento.alfrescoNodeId, {
        aspectNames: [
          ...new Set([...(nodo.aspectNames ?? []), ...aspectNames]),
        ],
        properties,
      });
      await this.marcarPendiente(documento, false);
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudieron sincronizar metadatos ${aspectNames.join(', ')} en Alfresco para nodo ${documento.alfrescoNodeId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      await this.marcarPendiente(documento, true);
      return false;
    }
  }

  private async marcarPendiente(
    documento: Documento,
    pendiente: boolean,
  ): Promise<void> {
    if (Boolean(documento.alfrescoSyncPendiente) === pendiente) return;
    documento.alfrescoSyncPendiente = pendiente;
    await this.documentoRepo?.update(documento.id, {
      alfrescoSyncPendiente: pendiente,
    });
  }

  private async appendDynamicProperties(
    metadatosExtra: Record<string, unknown> | undefined,
    targetProperties: Record<string, unknown>,
  ): Promise<boolean> {
    if (!metadatosExtra || !this.camposDocumentoService) return false;
    const campos = await this.camposDocumentoService
      .list(true, 'DOCUMENTO')
      .catch(() => []);
    const dynamicCampos = campos.filter((c) => !c.esSistema);
    if (dynamicCampos.length === 0) return false;

    let added = false;
    for (const campo of dynamicCampos) {
      const raw = metadatosExtra[campo.clave];
      if (raw === undefined) continue;
      if (
        raw === null ||
        raw === '' ||
        (Array.isArray(raw) && raw.length === 0)
      ) {
        targetProperties[campo.alfrescoPropiedad] = null;
        added = true;
        continue;
      }

      if (
        campo.tipoControl === 'LISTA' ||
        campo.tipoControl === 'SELECCION_MULTIPLE'
      ) {
        const list = Array.isArray(raw)
          ? raw.map((v) => String(v).trim()).filter(Boolean)
          : String(raw)
              .split(',')
              .map((v) => v.trim())
              .filter(Boolean);
        if (list.length > 0) {
          targetProperties[campo.alfrescoPropiedad] = list;
          added = true;
        }
      } else if (campo.tipoControl === 'NUMERO') {
        const num = Number(raw);
        if (Number.isFinite(num)) {
          targetProperties[campo.alfrescoPropiedad] = num;
          added = true;
        }
      } else if (campo.tipoControl === 'BOOLEANO') {
        const boolVal =
          typeof raw === 'boolean'
            ? raw
            : String(raw).trim().toLowerCase() === 'true';
        targetProperties[campo.alfrescoPropiedad] = boolVal;
        added = true;
      } else {
        const strVal = String(raw).trim();
        if (strVal) {
          targetProperties[campo.alfrescoPropiedad] = strVal;
          added = true;
        }
      }
    }

    return added;
  }
}
