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
  AuditoriaAlfrescoController,
  AutoridadesController,
  BusquedaAftsController,
  CarpetaMetadatosController,
  ComentariosController,
  EnlacesCompartidosController,
  ModelosCmmController,
  NodosAccionesController,
  NodosController,
  PapeleraController,
  SistemaController,
  SitiosController,
  TagsController,
} from './controllers';
import { CarpetaMetadatosConfig } from './entities';
import {
  AuditoriaAlfrescoService,
  AutoridadesService,
  BusquedaAftsService,
  CarpetaMetadatosService,
  ComentariosService,
  EnlacesCompartidosService,
  ModelosCmmService,
  NodosAccionesService,
  NodosService,
  PapeleraService,
  SistemaService,
  SitiosService,
  TagsService,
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
    NodosAccionesController,
    CarpetaMetadatosController,
    TagsController,
    ComentariosController,
    BusquedaAftsController,
    EnlacesCompartidosController,
    ModelosCmmController,
    AuditoriaAlfrescoController,
    AutoridadesController,
    PapeleraController,
    SistemaController,
  ],
  providers: [
    SitiosService,
    NodosService,
    NodosAccionesService,
    CarpetaMetadatosService,
    TagsService,
    ComentariosService,
    BusquedaAftsService,
    EnlacesCompartidosService,
    ModelosCmmService,
    AuditoriaAlfrescoService,
    AutoridadesService,
    PapeleraService,
    SistemaService,
  ],
  exports: [
    SitiosService,
    NodosService,
    NodosAccionesService,
    CarpetaMetadatosService,
    TagsService,
    ComentariosService,
    BusquedaAftsService,
    EnlacesCompartidosService,
    ModelosCmmService,
    AuditoriaAlfrescoService,
    AutoridadesService,
    PapeleraService,
    SistemaService,
  ],
})
export class RepositorioModule {}
