import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { Documento } from '../documentos/entities/documento.entity';
import { SeguridadModule } from '../seguridad';
import { CatalogosService } from './catalogos.service';
import {
  CorrelativosController,
  MetadatosController,
  PlantillasController,
  TiposDocumentalesController,
} from './controllers';
import { CatCorrelativoContador } from './entities/cat-correlativo-contador.entity';
import { CatCorrelativoSerie } from './entities/cat-correlativo-serie.entity';
import { CatMetadatoCampo } from './entities/cat-metadato-campo.entity';
import { CatPlantillaCarpeta } from './entities/cat-plantilla-carpeta.entity';
import { CatTipoDocumental } from './entities/cat-tipo-documental.entity';
import {
  CorrelativosService,
  MetadatosService,
  PlantillasService,
  TiposDocumentalesService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CatTipoDocumental,
      CatPlantillaCarpeta,
      CatMetadatoCampo,
      CatCorrelativoSerie,
      CatCorrelativoContador,
      Documento,
    ]),
    AuthModule,
    AlfrescoModule,
    SeguridadModule,
  ],
  controllers: [
    TiposDocumentalesController,
    PlantillasController,
    MetadatosController,
    CorrelativosController,
  ],
  providers: [
    CorrelativosService,
    TiposDocumentalesService,
    PlantillasService,
    MetadatosService,
    CatalogosService,
  ],
  exports: [
    CatalogosService,
    TiposDocumentalesService,
    PlantillasService,
    MetadatosService,
    CorrelativosService,
  ],
})
export class CatalogosModule {}
