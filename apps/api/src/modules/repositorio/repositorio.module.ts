import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { KeycloakAdminModule } from '../../integrations/keycloak';
import { AuthModule } from '../auth';
import { CatalogosModule } from '../catalogos';
import { Documento } from '../documentos/entities/documento.entity';
import { Expediente } from '../expedientes/entities/expediente.entity';
import { SeguridadModule } from '../seguridad';
import {
  AutoridadesController,
  CarpetaMetadatosController,
  NodosController,
  PapeleraController,
  SistemaController,
  SitiosController,
} from './controllers';
import { CarpetaMetadatosConfig } from './entities';
import {
  AutoridadesService,
  CarpetaMetadatosService,
  NodosService,
  PapeleraService,
  SistemaService,
  SitiosService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([Documento, Expediente, CarpetaMetadatosConfig]),
    AuthModule,
    AlfrescoModule,
    KeycloakAdminModule,
    SeguridadModule,
    CatalogosModule,
  ],
  controllers: [
    SitiosController,
    NodosController,
    CarpetaMetadatosController,
    AutoridadesController,
    PapeleraController,
    SistemaController,
  ],
  providers: [
    SitiosService,
    NodosService,
    CarpetaMetadatosService,
    AutoridadesService,
    PapeleraService,
    SistemaService,
  ],
  exports: [
    SitiosService,
    NodosService,
    CarpetaMetadatosService,
    AutoridadesService,
    PapeleraService,
    SistemaService,
  ],
})
export class RepositorioModule {}
