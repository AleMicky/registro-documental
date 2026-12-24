import { Module } from '@nestjs/common';
import { AlfrescoModule } from '../../integrations/alfresco';
import { KeycloakAdminModule } from '../../integrations/keycloak';
import { AuthModule } from '../auth';
import { PermisosGranularesController } from './controllers/permisos-granulares.controller';
import { SeguridadUsuariosController } from './controllers/seguridad-usuarios.controller';
import { SeguridadTwoFactorController } from './controllers/seguridad-two-factor.controller';
import { SeguridadRolesController } from './controllers/seguridad-roles.controller';
import { SeguridadGruposController } from './controllers/seguridad-grupos.controller';
import { DirectorioExternoGuard } from './guards/directorio-externo.guard';
import { SeguridadAdminGuard } from './guards/seguridad-admin.guard';
import { SeguridadController } from './seguridad.controller';
import { SeguridadService } from './seguridad.service';
import { PermisosGranularesService } from './services/permisos-granulares.service';
import { SincronizacionProgramadaService } from './services/sincronizacion-programada.service';

@Module({
  imports: [AuthModule, KeycloakAdminModule, AlfrescoModule],
  controllers: [
    PermisosGranularesController,
    SeguridadController,
    SeguridadUsuariosController,
    SeguridadTwoFactorController,
    SeguridadRolesController,
    SeguridadGruposController,
  ],
  providers: [
    SeguridadService,
    SeguridadAdminGuard,
    DirectorioExternoGuard,
    PermisosGranularesService,
    SincronizacionProgramadaService,
  ],
  exports: [SeguridadService, SeguridadAdminGuard, PermisosGranularesService],
})
export class SeguridadModule {}
