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
  EspecialidadesController,
  EsquemaCodificacionController,
  EstadosDocumentalesController,
  EtapasController,
  FormatosArchivoController,
  NivelesConfidencialidadController,
  PalabrasClaveController,
  ParametrosRepositorioController,
  PlantillasController,
  TiposDocumentalesController,
} from './controllers';
import { CatCampoAtributo } from './entities/cat-campo-atributo.entity';
import { CatCampoOpcion } from './entities/cat-campo-opcion.entity';
import { CatCampoOpcionAtributo } from './entities/cat-campo-opcion-atributo.entity';
import { CatCampoOpcionCondicion } from './entities/cat-campo-opcion-condicion.entity';
import { CatCampoDocumento } from './entities/cat-campo-documento.entity';
import { CatEsquemaCodificacion } from './entities/cat-esquema-codificacion.entity';
import { CatEspecialidad } from './entities/cat-especialidad.entity';
import { CatEstadoDocumental } from './entities/cat-estado-documental.entity';
import { CatEtapa } from './entities/cat-etapa.entity';
import { CatFormatoArchivo } from './entities/cat-formato-archivo.entity';
import { CatNivelConfidencialidad } from './entities/cat-nivel-confidencialidad.entity';
import { CatPalabraClave } from './entities/cat-palabra-clave.entity';
import { CatParametroRepositorio } from './entities/cat-parametro-repositorio.entity';
import { CatPlantillaCarpeta } from './entities/cat-plantilla-carpeta.entity';
import { CatTipoDocumental } from './entities/cat-tipo-documental.entity';
import {
  CampoAtributosService,
  CampoOpcionesService,
  CamposDocumentoService,
  EspecialidadesService,
  EsquemaCodificacionService,
  EstadosDocumentalesService,
  EtapasService,
  FormatosArchivoService,
  NivelesConfidencialidadService,
  PalabrasClaveService,
  ParametrosRepositorioService,
  PlantillasService,
  TiposDocumentalesService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CatCampoDocumento,
      CatCampoAtributo,
      CatCampoOpcion,
      CatCampoOpcionAtributo,
      CatCampoOpcionCondicion,
      CatEsquemaCodificacion,
      CatTipoDocumental,
      CatPlantillaCarpeta,
      CatEspecialidad,
      CatEtapa,
      CatPalabraClave,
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
    EsquemaCodificacionController,
    TiposDocumentalesController,
    PlantillasController,
    EspecialidadesController,
    EtapasController,
    PalabrasClaveController,
    FormatosArchivoController,
    EstadosDocumentalesController,
    NivelesConfidencialidadController,
    ParametrosRepositorioController,
  ],
  providers: [
    CampoAtributosService,
    CampoOpcionesService,
    CamposDocumentoService,
    EsquemaCodificacionService,
    TiposDocumentalesService,
    PlantillasService,
    EspecialidadesService,
    EtapasService,
    PalabrasClaveService,
    FormatosArchivoService,
    EstadosDocumentalesService,
    NivelesConfidencialidadService,
    ParametrosRepositorioService,
    CatalogosService,
  ],
  exports: [
    CatalogosService,
    CamposDocumentoService,
    EsquemaCodificacionService,
    TiposDocumentalesService,
    PlantillasService,
    EspecialidadesService,
    EtapasService,
    PalabrasClaveService,
    FormatosArchivoService,
    EstadosDocumentalesService,
    NivelesConfidencialidadService,
    ParametrosRepositorioService,
  ],
})
export class CatalogosModule {}
