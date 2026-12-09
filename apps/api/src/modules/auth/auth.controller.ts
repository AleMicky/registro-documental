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
import { AuthService, type AuthSessionResponse } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { LoginDto, LogoutDto, RefreshTokenDto } from './dto/auth.dto';
import { KeycloakJwtGuard } from './guards/keycloak-jwt.guard';
import type { AuthenticatedUser } from './types/auth.types';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión con credenciales contra Keycloak' })
  login(@Body() dto: LoginDto): Promise<AuthSessionResponse> {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renovar access token usando refresh token' })
  refresh(@Body() dto: RefreshTokenDto): Promise<AuthSessionResponse> {
    return this.authService.refresh(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar sesión y revocar refresh token en Keycloak' })
  logout(@Body() dto: LogoutDto): Promise<{ ok: boolean }> {
    return this.authService.logout(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(KeycloakJwtGuard)
  @ApiOperation({ summary: 'Retorna el perfil del usuario autenticado' })
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
