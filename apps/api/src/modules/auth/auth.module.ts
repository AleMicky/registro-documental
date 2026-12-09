import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { KeycloakJwtGuard } from './guards/keycloak-jwt.guard';
import { RolesGuard } from './guards/roles.guard';

@Module({
  controllers: [AuthController],
  providers: [KeycloakJwtGuard, RolesGuard],
  exports: [KeycloakJwtGuard, RolesGuard],
})
export class AuthModule {}
