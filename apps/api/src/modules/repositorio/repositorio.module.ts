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
  EnlacesCompartidosController,
  ModelosCmmController,
  NodosAccionesController,
  NodosController,
  PapeleraController,
  SistemaController,
  SitioConfigController,
  SitiosController,
} from './controllers';
import { CarpetaMetadatosConfig, SitioConfig } from './entities';
import {
  AuditoriaAlfrescoService,
  AutoridadesService,
  BusquedaAftsService,
  CarpetaMetadatosService,
  EnlacesCompartidosService,
  ModelosCmmService,
  NodosAccionesService,
  NodosService,
  PapeleraService,
  SistemaService,
  SitioConfigService,
  SitioFormatoCodigoService,
  SitioInicialService,
  SitioLimpiezaService,
  SitiosService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Documento,
      Expediente,
      CarpetaMetadatosConfig,
      SitioConfig,
    ]),
    AuthModule,
    AlfrescoModule,
    KeycloakAdminModule,
    SeguridadModule,
    CatalogosModule,
  ],
  controllers: [
    SitiosController,
    SitioConfigController,
    NodosController,
    NodosAccionesController,
    CarpetaMetadatosController,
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
    SitioInicialService,
    SitioFormatoCodigoService,
    SitioLimpiezaService,
    SitioConfigService,
    NodosService,
    NodosAccionesService,
    CarpetaMetadatosService,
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
    SitioConfigService,
    NodosService,
    NodosAccionesService,
    CarpetaMetadatosService,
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
