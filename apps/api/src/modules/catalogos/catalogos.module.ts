import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { Documento } from '../documentos/entities/documento.entity';
import { SeguridadModule } from '../seguridad';
import { CatalogosService } from './catalogos.service';
import {
  EspecialidadesController,
  EtapasController,
  FormatosArchivoController,
  MatrizCodificacionController,
  PalabrasClaveController,
  PlantillasController,
  TiposDocumentalesController,
} from './controllers';
import { CatEspecialidad } from './entities/cat-especialidad.entity';
import { CatEtapa } from './entities/cat-etapa.entity';
import { CatFormatoArchivo } from './entities/cat-formato-archivo.entity';
import { CatMatrizCodificacion } from './entities/cat-matriz-codificacion.entity';
import { CatPalabraClave } from './entities/cat-palabra-clave.entity';
import { CatPlantillaCarpeta } from './entities/cat-plantilla-carpeta.entity';
import { CatTipoDocumental } from './entities/cat-tipo-documental.entity';
import {
  EspecialidadesService,
  EtapasService,
  FormatosArchivoService,
  MatrizCodificacionService,
  PalabrasClaveService,
  PlantillasService,
  TiposDocumentalesService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CatTipoDocumental,
      CatPlantillaCarpeta,
      CatEspecialidad,
      CatEtapa,
      CatPalabraClave,
      CatFormatoArchivo,
      CatMatrizCodificacion,
      Documento,
    ]),
    AuthModule,
    AlfrescoModule,
    SeguridadModule,
  ],
  controllers: [
    TiposDocumentalesController,
    PlantillasController,
    EspecialidadesController,
    EtapasController,
    PalabrasClaveController,
    FormatosArchivoController,
    MatrizCodificacionController,
  ],
  providers: [
    TiposDocumentalesService,
    PlantillasService,
    EspecialidadesService,
    EtapasService,
    PalabrasClaveService,
    FormatosArchivoService,
    MatrizCodificacionService,
    CatalogosService,
  ],
  exports: [
    CatalogosService,
    TiposDocumentalesService,
    PlantillasService,
    EspecialidadesService,
    EtapasService,
    PalabrasClaveService,
    FormatosArchivoService,
    MatrizCodificacionService,
  ],
})
export class CatalogosModule {}
