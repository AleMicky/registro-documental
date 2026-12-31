import { SubidasModule } from '../../common/uploads/archivo-subido';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { CatalogosModule } from '../catalogos';
import { ExpedientesModule } from '../expedientes';
import { RepositorioModule } from '../repositorio';
import { SeguridadModule } from '../seguridad';
import {
  CodificacionController,
  DocumentosBusquedaController,
  DocumentosController,
  DocumentosFlujoController,
  DocumentosOperacionesController,
  DocumentosRelacionesController,
  DocumentosVersionesController,
} from './controllers';
import { CatTipoRelacionDocumento } from './entities/cat-tipo-relacion-documento.entity';
import { CatFlujoTransicion } from './entities/cat-flujo-transicion.entity';
import { DocumentoAdjunto } from './entities/documento-adjunto.entity';
import { DocumentoFlujoEvento } from './entities/documento-flujo-evento.entity';
import { DocumentoHistorialResponsable } from './entities/documento-historial-responsable.entity';
import { DocumentoRelacion } from './entities/documento-relacion.entity';
import { DocumentoRevision } from './entities/documento-revision.entity';
import { Documento } from './entities/documento.entity';
import {
  AlfrescoMetadatosSyncService,
  CodificacionDinamicaService,
  CodificacionService,
  DocumentosAccessService,
  DocumentosBusquedaService,
  DocumentosConteosService,
  DocumentosFragmentosService,
  DocumentosFlujoService,
  DocumentosOperacionesService,
  DocumentosValoresService,
  DocumentosRelacionesService,
  DocumentosRestauracionService,
  DocumentosService,
  DocumentosVersionesService,
} from './services';
import { DocumentoNodeAccessPolicy } from './services/documento-node-access.policy';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Documento,
      DocumentoAdjunto,
      CatFlujoTransicion,
      DocumentoRevision,
      DocumentoFlujoEvento,
      DocumentoHistorialResponsable,
      CatTipoRelacionDocumento,
      DocumentoRelacion,
    ]),
    AuthModule,
    AlfrescoModule,
    CatalogosModule,
    ExpedientesModule,
    RepositorioModule,
    SeguridadModule,
    SubidasModule,
  ],
  controllers: [
    // Rutas estáticas (/codificacion, /buscar, /catalogar, /by-folder/:folderId) antes de /:id
    CodificacionController,
    DocumentosBusquedaController,
    DocumentosOperacionesController,
    DocumentosFlujoController,
    DocumentosRelacionesController,
    DocumentosVersionesController,
    DocumentosController,
  ],
  providers: [
    AlfrescoMetadatosSyncService,
    CodificacionDinamicaService,
    CodificacionService,
    DocumentosAccessService,
    DocumentoNodeAccessPolicy,
    DocumentosService,
    DocumentosFlujoService,
    DocumentosOperacionesService,
    DocumentosRelacionesService,
    DocumentosRestauracionService,
    DocumentosVersionesService,
    DocumentosBusquedaService,
    DocumentosValoresService,
    DocumentosConteosService,
    DocumentosFragmentosService,
  ],
  exports: [
    AlfrescoMetadatosSyncService,
    CodificacionDinamicaService,
    CodificacionService,
    DocumentosAccessService,
    DocumentosService,
    DocumentosFlujoService,
    DocumentosOperacionesService,
    DocumentosVersionesService,
    DocumentosBusquedaService,
    TypeOrmModule,
  ],
})
export class DocumentosModule {}
