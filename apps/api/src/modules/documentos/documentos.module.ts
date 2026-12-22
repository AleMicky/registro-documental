import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { CatalogosModule } from '../catalogos';
import { ExpedientesModule } from '../expedientes';
import {
  CodificacionController,
  DocumentosBusquedaController,
  DocumentosController,
  DocumentosOperacionesController,
  DocumentosVersionesController,
} from './controllers';
import { DocumentoAdjunto } from './entities/documento-adjunto.entity';
import { Documento } from './entities/documento.entity';
import {
  AlfrescoMetadatosSyncService,
  CodificacionService,
  DocumentosAccessService,
  DocumentosBusquedaService,
  DocumentosOperacionesService,
  DocumentosService,
  DocumentosVersionesService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([Documento, DocumentoAdjunto]),
    AuthModule,
    AlfrescoModule,
    CatalogosModule,
    ExpedientesModule,
  ],
  controllers: [
    // Rutas estáticas (/codificacion, /buscar, /catalogar, /by-folder/:folderId) antes de /:id
    CodificacionController,
    DocumentosBusquedaController,
    DocumentosOperacionesController,
    DocumentosVersionesController,
    DocumentosController,
  ],
  providers: [
    AlfrescoMetadatosSyncService,
    CodificacionService,
    DocumentosAccessService,
    DocumentosService,
    DocumentosOperacionesService,
    DocumentosVersionesService,
    DocumentosBusquedaService,
  ],
  exports: [
    AlfrescoMetadatosSyncService,
    CodificacionService,
    DocumentosAccessService,
    DocumentosService,
    DocumentosOperacionesService,
    DocumentosVersionesService,
    DocumentosBusquedaService,
    TypeOrmModule,
  ],
})
export class DocumentosModule {}
