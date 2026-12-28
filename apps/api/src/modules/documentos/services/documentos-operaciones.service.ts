import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import { EstadosDocumentalesService } from '../../catalogos/services/estados-documentales.service';
import { AuditoriaService } from '../../auditoria';
import { ExpedientesService } from '../../expedientes';
import { Documento } from '../entities/documento.entity';
import { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';
import { DocumentosAccessService } from './documentos-access.service';
import { CodificacionDinamicaService } from './codificacion-dinamica.service';
import { CodificacionService } from './codificacion.service';
import { DocumentosListadoCarpeta } from './documentos-operaciones/documentos-listado-carpeta';
import { DocumentosCatalogacion } from './documentos-operaciones/documentos-catalogacion';
import { DocumentosTraslado } from './documentos-operaciones/documentos-traslado';

@Injectable()
export class DocumentosOperacionesService {
  readonly listByFolder: DocumentosListadoCarpeta['listByFolder'];
  readonly catalogar: DocumentosCatalogacion['catalogar'];
  readonly mover: DocumentosTraslado['mover'];

  constructor(
    @InjectRepository(Documento)
    documentoRepo: Repository<Documento>,
    expedientesService: ExpedientesService,
    alfrescoService: AlfrescoService,
    accessService: DocumentosAccessService,
    @Optional() auditoriaService?: AuditoriaService,
    @Optional() alfrescoSyncService?: AlfrescoMetadatosSyncService,
    @Optional() estadosService?: EstadosDocumentalesService,
    @Optional() codificacionService?: CodificacionService,
    @Optional() codificacionDinamicaService?: CodificacionDinamicaService,
  ) {
    const listado = new DocumentosListadoCarpeta(
      documentoRepo,
      expedientesService,
      alfrescoService,
      accessService,
      auditoriaService,
      alfrescoSyncService,
    );
    const catalogo = new DocumentosCatalogacion(
      { codificacionService, codificacionDinamicaService },
      documentoRepo,
      expedientesService,
      alfrescoService,
      accessService,
      auditoriaService,
      alfrescoSyncService,
      estadosService,
    );
    const traslado = new DocumentosTraslado(
      documentoRepo,
      expedientesService,
      alfrescoService,
      accessService,
      auditoriaService,
      alfrescoSyncService,
      estadosService,
    );

    this.listByFolder = listado.listByFolder.bind(listado);
    this.catalogar = catalogo.catalogar.bind(catalogo);
    this.mover = traslado.mover.bind(traslado);
  }
}
