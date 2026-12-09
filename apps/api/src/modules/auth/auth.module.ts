import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { KeycloakJwtGuard } from './guards/keycloak-jwt.guard';
import { RolesGuard } from './guards/roles.guard';

@Module({
  controllers: [AuthController],
  providers: [AuthService, KeycloakJwtGuard, RolesGuard],
  exports: [AuthService, KeycloakJwtGuard, RolesGuard],
})
export class AuthModule {}
