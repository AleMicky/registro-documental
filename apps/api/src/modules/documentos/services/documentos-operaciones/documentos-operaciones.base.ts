import { InternalServerErrorException, Logger, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../../integrations/alfresco';
import type { EstadosDocumentalesService } from '../../../catalogos/services/estados-documentales.service';
import { AuditoriaService } from '../../../auditoria';
import { ExpedientesService } from '../../../expedientes';
import { Documento } from '../../entities/documento.entity';
import type { AlfrescoMetadatosSyncService } from '../alfresco-metadatos-sync.service';
import { DocumentosAccessService } from '../documentos-access.service';

export class DocumentosOperacionesBase {
  protected readonly logger = new Logger('DocumentosOperacionesService');

  constructor(
    @InjectRepository(Documento)
    protected readonly documentoRepo: Repository<Documento>,
    protected readonly expedientesService: ExpedientesService,
    protected readonly alfrescoService: AlfrescoService,
    protected readonly accessService: DocumentosAccessService,
    @Optional() protected readonly auditoriaService?: AuditoriaService,
    protected readonly alfrescoSyncService?: AlfrescoMetadatosSyncService,
    protected readonly estadosService?: EstadosDocumentalesService,
  ) {}

  async estaRetirado(estado: string): Promise<boolean> {
    if (!this.estadosService) {
      throw new InternalServerErrorException(
        'No está disponible el catálogo de estados documentales.',
      );
    }
    return (await this.estadosService.codigosRetirados()).includes(estado);
  }
}
