import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { Documento } from '../documentos/entities/documento.entity';
import { SeguridadModule } from '../seguridad';
import { CatalogosController } from './catalogos.controller';
import { CatalogosService } from './catalogos.service';
import { CatArea } from './entities/cat-area.entity';
import { CatCorrelativoContador } from './entities/cat-correlativo-contador.entity';
import { CatCorrelativoSerie } from './entities/cat-correlativo-serie.entity';
import { CatMetadatoCampo } from './entities/cat-metadato-campo.entity';
import { CatPlantillaCarpeta } from './entities/cat-plantilla-carpeta.entity';
import { CatTipoDocumental } from './entities/cat-tipo-documental.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CatArea,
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
  controllers: [CatalogosController],
  providers: [CatalogosService],
  exports: [CatalogosService],
})
export class CatalogosModule {}
