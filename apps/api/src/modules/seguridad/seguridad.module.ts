import { Module } from '@nestjs/common';
import { AlfrescoModule } from '../../integrations/alfresco';
import { KeycloakAdminModule } from '../../integrations/keycloak';
import { AuthModule } from '../auth';
import { PermisosGranularesController } from './controllers/permisos-granulares.controller';
import { SeguridadAdminGuard } from './guards/seguridad-admin.guard';
import { SeguridadController } from './seguridad.controller';
import { SeguridadService } from './seguridad.service';
import { PermisosGranularesService } from './services/permisos-granulares.service';

@Module({
  imports: [AuthModule, KeycloakAdminModule, AlfrescoModule],
  controllers: [PermisosGranularesController, SeguridadController],
  providers: [SeguridadService, SeguridadAdminGuard, PermisosGranularesService],
  exports: [SeguridadService, SeguridadAdminGuard, PermisosGranularesService],
})
export class SeguridadModule {}
