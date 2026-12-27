import { InternalServerErrorException, Logger, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../../integrations/alfresco';
import { EstadosDocumentalesService } from '../../../catalogos/services/estados-documentales.service';
import { AuditoriaService } from '../../../auditoria';
import { ExpedientesService } from '../../../expedientes';
import { CarpetaMetadatosService } from '../../../repositorio';
import { Documento } from '../../entities/documento.entity';
import { AlfrescoMetadatosSyncService } from '../alfresco-metadatos-sync.service';
import { CodificacionDinamicaService } from '../codificacion-dinamica.service';
import { CodificacionService } from '../codificacion.service';
import { DocumentosAccessService } from '../documentos-access.service';

export class DocumentosBase {
  protected readonly logger = new Logger('DocumentosService');

  constructor(
    @InjectRepository(Documento)
    protected readonly documentoRepo: Repository<Documento>,
    protected readonly expedientesService: ExpedientesService,
    protected readonly alfrescoService: AlfrescoService,
    protected readonly accessService: DocumentosAccessService,
    @Optional() protected readonly auditoriaService?: AuditoriaService,
    @Optional() protected readonly codificacionService?: CodificacionService,
    @Optional()
    protected readonly alfrescoSyncService?: AlfrescoMetadatosSyncService,
    @Optional()
    protected readonly carpetaMetadatosService?: CarpetaMetadatosService,
    @Optional()
    protected readonly codificacionDinamicaService?: CodificacionDinamicaService,
    @Optional()
    protected readonly estadosService?: EstadosDocumentalesService,
  ) {}

  async cleanupAlfrescoNode(nodeId: string): Promise<void> {
    try {
      await this.alfrescoService.deleteNode(nodeId, true);
    } catch (cleanupError) {
      this.logger.warn(
        `No se pudo revertir el nodo ${nodeId} en Alfresco tras error de BD: ${
          cleanupError instanceof Error
            ? cleanupError.message
            : String(cleanupError)
        }`,
      );
    }
  }

  resolverEstadoNuevo(preferido?: string | null): Promise<string> {
    if (!this.estadosService) {
      throw new InternalServerErrorException(
        'No está disponible el catálogo de estados documentales.',
      );
    }
    return this.estadosService.resolverEstadoNuevo(preferido);
  }

  async estaRetirado(estado: string): Promise<boolean> {
    if (!this.estadosService) {
      throw new InternalServerErrorException(
        'No está disponible el catálogo de estados documentales.',
      );
    }
    return (await this.estadosService.codigosRetirados()).includes(estado);
  }

  getRevisionInicial(): Promise<string> {
    if (!this.codificacionService) {
      throw new InternalServerErrorException(
        'No está disponible el servicio de codificación.',
      );
    }
    return this.codificacionService.getRevisionInicial();
  }
}
