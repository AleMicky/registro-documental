import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../decorators/current-user.decorator';
import { LoginDto } from '../dto/login.dto';
import { LogoutDto } from '../dto/logout.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { KeycloakJwtGuard } from '../guards/keycloak-jwt.guard';
import { AuthSessionService } from '../services/auth-session.service';
import type { AuthenticatedUser } from '../types/auth.types';
import type { AuthSessionResponse } from '../types/session.types';

@ApiTags('Auth')
@Controller('auth')
export class AuthSessionController {
  constructor(private readonly authSessionService: AuthSessionService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión con credenciales contra Keycloak' })
  login(@Body() dto: LoginDto): Promise<AuthSessionResponse> {
    return this.authSessionService.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renovar access token usando refresh token' })
  refresh(@Body() dto: RefreshTokenDto): Promise<AuthSessionResponse> {
    return this.authSessionService.refresh(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar sesión y revocar refresh token en Keycloak' })
  logout(@Body() dto: LogoutDto): Promise<{ ok: boolean }> {
    return this.authSessionService.logout(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(KeycloakJwtGuard)
  @ApiOperation({ summary: 'Retorna el perfil del usuario autenticado' })
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
