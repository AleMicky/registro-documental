import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './decorators/current-user.decorator';
import { KeycloakJwtGuard } from './guards/keycloak-jwt.guard';
import type { AuthenticatedUser } from './types/auth.types';

@ApiTags('Auth')
@ApiBearerAuth()
@Controller('auth')
export class AuthController {
  @Get('me')
  @UseGuards(KeycloakJwtGuard)
  @ApiOperation({ summary: 'Retorna el perfil del usuario autenticado' })
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
