import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { KeycloakJwtGuard, Roles, RolesGuard } from '../../modules/auth';

export function Protected(...roles: string[]) {
  if (roles.length > 0) {
    return applyDecorators(
      ApiBearerAuth(),
      UseGuards(KeycloakJwtGuard, RolesGuard),
      Roles(...roles),
    );
  }

  return applyDecorators(ApiBearerAuth(), UseGuards(KeycloakJwtGuard));
}
