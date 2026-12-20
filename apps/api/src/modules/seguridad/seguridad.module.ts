import { Module } from '@nestjs/common';
import { AlfrescoModule } from '../../integrations/alfresco';
import { KeycloakAdminModule } from '../../integrations/keycloak';
import { AuthModule } from '../auth';
import { SeguridadAdminGuard } from './guards/seguridad-admin.guard';
import { SeguridadController } from './seguridad.controller';
import { SeguridadService } from './seguridad.service';

@Module({
  imports: [AuthModule, KeycloakAdminModule, AlfrescoModule],
  controllers: [SeguridadController],
  providers: [SeguridadService, SeguridadAdminGuard],
  exports: [SeguridadService, SeguridadAdminGuard],
})
export class SeguridadModule {}
