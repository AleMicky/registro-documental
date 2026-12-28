import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { Documento } from '../documentos/entities/documento.entity';
import { SeguridadModule } from '../seguridad';
import { CatalogosService } from './catalogos.service';
import {
  CampoOpcionesController,
  CamposDocumentoController,
  EsquemaCodificacionController,
  EstadosDocumentalesController,
  FormatosArchivoController,
  NivelesConfidencialidadController,
  ParametrosRepositorioController,
  PlantillasController,
  SeccionesCampoController,
  TiposDocumentalesController,
} from './controllers';
import { CatCampoAtributo } from './entities/cat-campo-atributo.entity';
import { CatCampoOpcion } from './entities/cat-campo-opcion.entity';
import { CatCampoOpcionAtributo } from './entities/cat-campo-opcion-atributo.entity';
import { CatCampoOpcionCondicion } from './entities/cat-campo-opcion-condicion.entity';
import { CatCampoDocumento } from './entities/cat-campo-documento.entity';
import { CatEsquemaCodificacion } from './entities/cat-esquema-codificacion.entity';
import { CatEstadoDocumental } from './entities/cat-estado-documental.entity';
import { CatFormatoArchivo } from './entities/cat-formato-archivo.entity';
import { CatNivelConfidencialidad } from './entities/cat-nivel-confidencialidad.entity';
import { CatParametroRepositorio } from './entities/cat-parametro-repositorio.entity';
import { CatPlantillaCarpeta } from './entities/cat-plantilla-carpeta.entity';
import { CatSeccionCampo } from './entities/cat-seccion-campo.entity';
import { CatTipoDocumental } from './entities/cat-tipo-documental.entity';
import {
  CampoAtributosService,
  CampoOpcionesService,
  CampoSinonimosService,
  CamposDocumentoService,
  CamposDocumentoLoteService,
  EsquemaCodificacionService,
  EstadosDocumentalesService,
  FormatosArchivoService,
  NivelesConfidencialidadService,
  ParametrosRepositorioService,
  PlantillasService,
  SeccionesCampoService,
  TiposDocumentalesService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CatCampoDocumento,
      CatSeccionCampo,
      CatCampoAtributo,
      CatCampoOpcion,
      CatCampoOpcionAtributo,
      CatCampoOpcionCondicion,
      CatEsquemaCodificacion,
      CatTipoDocumental,
      CatPlantillaCarpeta,
      CatFormatoArchivo,
      CatEstadoDocumental,
      CatNivelConfidencialidad,
      CatParametroRepositorio,
      Documento,
    ]),
    AuthModule,
    AlfrescoModule,
    SeguridadModule,
  ],
  controllers: [
    CampoOpcionesController,
    CamposDocumentoController,
    SeccionesCampoController,
    EsquemaCodificacionController,
    TiposDocumentalesController,
    PlantillasController,
    FormatosArchivoController,
    EstadosDocumentalesController,
    NivelesConfidencialidadController,
    ParametrosRepositorioController,
  ],
  providers: [
    CampoSinonimosService,
    CampoAtributosService,
    CampoOpcionesService,
    CamposDocumentoService,
    CamposDocumentoLoteService,
    SeccionesCampoService,
    EsquemaCodificacionService,
    TiposDocumentalesService,
    PlantillasService,
    FormatosArchivoService,
    EstadosDocumentalesService,
    NivelesConfidencialidadService,
    ParametrosRepositorioService,
    CatalogosService,
  ],
  exports: [
    CampoSinonimosService,
    CatalogosService,
    CamposDocumentoService,
    EsquemaCodificacionService,
    TiposDocumentalesService,
    PlantillasService,
    FormatosArchivoService,
    EstadosDocumentalesService,
    NivelesConfidencialidadService,
    ParametrosRepositorioService,
  ],
})
export class CatalogosModule {}
