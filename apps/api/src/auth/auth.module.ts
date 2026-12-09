import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { KeycloakJwtGuard } from './keycloak-jwt.guard';
import { RolesGuard } from './roles.guard';

@Module({
  controllers: [AuthController],
  providers: [KeycloakJwtGuard, RolesGuard],
  exports: [KeycloakJwtGuard, RolesGuard],
})
export class AuthModule {}
