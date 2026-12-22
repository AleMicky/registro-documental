import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { Documento } from '../documentos/entities/documento.entity';
import { SeguridadModule } from '../seguridad';
import { CatalogosService } from './catalogos.service';
import {
  PlantillasController,
  TiposDocumentalesController,
} from './controllers';
import { CatPlantillaCarpeta } from './entities/cat-plantilla-carpeta.entity';
import { CatTipoDocumental } from './entities/cat-tipo-documental.entity';
import {
  PlantillasService,
  TiposDocumentalesService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CatTipoDocumental,
      CatPlantillaCarpeta,
      Documento,
    ]),
    AuthModule,
    AlfrescoModule,
    SeguridadModule,
  ],
  controllers: [
    TiposDocumentalesController,
    PlantillasController,
  ],
  providers: [
    TiposDocumentalesService,
    PlantillasService,
    CatalogosService,
  ],
  exports: [
    CatalogosService,
    TiposDocumentalesService,
    PlantillasService,
  ],
})
export class CatalogosModule {}
