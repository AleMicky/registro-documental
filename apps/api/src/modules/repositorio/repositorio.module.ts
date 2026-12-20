import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { KeycloakAdminModule } from '../../integrations/keycloak';
import { AuthModule } from '../auth';
import { CatalogosModule } from '../catalogos';
import { Documento } from '../documentos/entities/documento.entity';
import { Expediente } from '../expedientes/entities/expediente.entity';
import { SeguridadModule } from '../seguridad';
import { RepositorioController } from './repositorio.controller';
import { RepositorioService } from './repositorio.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Documento, Expediente]),
    AuthModule,
    AlfrescoModule,
    KeycloakAdminModule,
    SeguridadModule,
    CatalogosModule,
  ],
  controllers: [RepositorioController],
  providers: [RepositorioService],
  exports: [RepositorioService],
})
export class RepositorioModule {}
