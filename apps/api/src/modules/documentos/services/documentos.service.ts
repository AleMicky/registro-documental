import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import { EstadosDocumentalesService } from '../../catalogos/services/estados-documentales.service';
import { AuditoriaService } from '../../auditoria';
import { ExpedientesService } from '../../expedientes';
import { CarpetaMetadatosService } from '../../repositorio';
import { Documento } from '../entities/documento.entity';
import { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';
import { CodificacionDinamicaService } from './codificacion-dinamica.service';
import { CodificacionService } from './codificacion.service';
import { DocumentosAccessService } from './documentos-access.service';
import { DocumentosCreacion } from './documentos/documentos-creacion';
import { DocumentosConsultas } from './documentos/documentos-consultas';
import { DocumentosCambios } from './documentos/documentos-cambios';

@Injectable()
export class DocumentosService {
  readonly create: DocumentosCreacion['create'];
  readonly findAll: DocumentosConsultas['findAll'];
  readonly findOne: DocumentosConsultas['findOne'];
  readonly update: DocumentosCambios['update'];
  readonly resincronizar: DocumentosCambios['resincronizar'];
  readonly remove: DocumentosCambios['remove'];

  constructor(
    @InjectRepository(Documento)
    documentoRepo: Repository<Documento>,
    expedientesService: ExpedientesService,
    alfrescoService: AlfrescoService,
    accessService: DocumentosAccessService,
    @Optional() auditoriaService?: AuditoriaService,
    @Optional() codificacionService?: CodificacionService,
    @Optional()
    alfrescoSyncService?: AlfrescoMetadatosSyncService,
    @Optional()
    carpetaMetadatosService?: CarpetaMetadatosService,
    @Optional()
    codificacionDinamicaService?: CodificacionDinamicaService,
    @Optional()
    estadosService?: EstadosDocumentalesService,
  ) {
    const creacion = new DocumentosCreacion(
      documentoRepo,
      expedientesService,
      alfrescoService,
      accessService,
      auditoriaService,
      codificacionService,
      alfrescoSyncService,
      carpetaMetadatosService,
      codificacionDinamicaService,
      estadosService,
    );
    const consultas = new DocumentosConsultas(
      documentoRepo,
      expedientesService,
      alfrescoService,
      accessService,
      auditoriaService,
      codificacionService,
      alfrescoSyncService,
      carpetaMetadatosService,
      codificacionDinamicaService,
      estadosService,
    );
    const cambios = new DocumentosCambios(
      documentoRepo,
      expedientesService,
      alfrescoService,
      accessService,
      auditoriaService,
      codificacionService,
      alfrescoSyncService,
      carpetaMetadatosService,
      codificacionDinamicaService,
      estadosService,
    );

    this.create = creacion.create.bind(creacion);
    this.findAll = consultas.findAll.bind(consultas);
    this.findOne = consultas.findOne.bind(consultas);
    this.update = cambios.update.bind(cambios);
    this.resincronizar = cambios.resincronizar.bind(cambios);
    this.remove = cambios.remove.bind(cambios);
  }
}
