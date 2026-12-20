import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { Documento } from '../documentos/entities/documento.entity';
import { SeguridadModule } from '../seguridad';
import { CatalogosController } from './catalogos.controller';
import { CatalogosService } from './catalogos.service';
import { CatArea } from './entities/cat-area.entity';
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
