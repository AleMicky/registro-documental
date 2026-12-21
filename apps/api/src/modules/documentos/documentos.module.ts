import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { CatalogosModule } from '../catalogos';
import { ExpedientesModule } from '../expedientes';
import {
  DocumentosBusquedaController,
  DocumentosController,
  DocumentosOperacionesController,
  DocumentosVersionesController,
} from './controllers';
import { Documento } from './entities/documento.entity';
import {
  DocumentosAccessService,
  DocumentosBusquedaService,
  DocumentosOperacionesService,
  DocumentosService,
  DocumentosVersionesService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([Documento]),
    AuthModule,
    AlfrescoModule,
    CatalogosModule,
    ExpedientesModule,
  ],
  controllers: [
    // Rutas estáticas (/buscar, /catalogar, /by-folder/:folderId) antes de /:id
    DocumentosBusquedaController,
    DocumentosOperacionesController,
    DocumentosVersionesController,
    DocumentosController,
  ],
  providers: [
    DocumentosAccessService,
    DocumentosService,
    DocumentosOperacionesService,
    DocumentosVersionesService,
    DocumentosBusquedaService,
  ],
  exports: [
    DocumentosAccessService,
    DocumentosService,
    DocumentosOperacionesService,
    DocumentosVersionesService,
    DocumentosBusquedaService,
    TypeOrmModule,
  ],
})
export class DocumentosModule {}
