import { Module } from '@nestjs/common';
import { KeycloakAdminModule } from '../../integrations/keycloak';
import { AuthSessionController, PerfilController } from './controllers';
import { KeycloakJwtGuard } from './guards/keycloak-jwt.guard';
import { RolesGuard } from './guards/roles.guard';
import { AuthSessionService, PerfilService } from './services';

@Module({
  imports: [KeycloakAdminModule],
  controllers: [AuthSessionController, PerfilController],
  providers: [AuthSessionService, PerfilService, KeycloakJwtGuard, RolesGuard],
  exports: [AuthSessionService, PerfilService, KeycloakJwtGuard, RolesGuard],
})
export class AuthModule {}
