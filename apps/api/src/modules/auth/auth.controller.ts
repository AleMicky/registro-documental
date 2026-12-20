import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Optional,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuditoriaService } from '../auditoria/auditoria.service';
import {
  AuthService,
  type AuthSessionResponse,
  type MyProfileResponse,
} from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { LoginDto, LogoutDto, RefreshTokenDto } from './dto/auth.dto';
import { KeycloakJwtGuard } from './guards/keycloak-jwt.guard';
import type { AuthenticatedUser } from './types/auth.types';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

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

  @Get('perfil')
  @ApiBearerAuth()
  @UseGuards(KeycloakJwtGuard)
  @ApiOperation({
    summary:
      'Retorna el perfil completo del usuario autenticado, sus grupos y su configuración 2FA',
  })
  getMyProfile(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyProfileResponse> {
    return this.authService.getMyProfile(user);
  }

  @Post('mi-2fa/solicitar')
  @ApiBearerAuth()
  @UseGuards(KeycloakJwtGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Activa la acción CONFIGURE_TOTP en la cuenta del usuario autenticado para configurar 2FA',
  })
  async requestMyTwoFactorSetup(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyProfileResponse> {
    const profile = await this.authService.requestMyTwoFactorSetup(user);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'PERFIL_2FA_SOLICITADO',
      recursoTipo: 'USUARIO',
      recursoId: user.sub,
      recursoNombre: user.username,
    });
    return profile;
  }

  @Delete('mi-2fa/solicitar')
  @ApiBearerAuth()
  @UseGuards(KeycloakJwtGuard)
  @ApiOperation({
    summary:
      'Cancela la acción pendiente CONFIGURE_TOTP del usuario autenticado',
  })
  async cancelMyTwoFactorSetup(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyProfileResponse> {
    const profile = await this.authService.cancelMyTwoFactorSetup(user);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'PERFIL_2FA_SOLICITUD_CANCELADA',
      recursoTipo: 'USUARIO',
      recursoId: user.sub,
      recursoNombre: user.username,
    });
    return profile;
  }

  @Delete('mi-2fa/credenciales/:credentialId')
  @ApiBearerAuth()
  @UseGuards(KeycloakJwtGuard)
  @ApiOperation({
    summary:
      'Elimina un dispositivo autenticador OTP específico de la cuenta del usuario autenticado',
  })
  async removeMyTwoFactorCredential(
    @CurrentUser() user: AuthenticatedUser,
    @Param('credentialId') credentialId: string,
  ): Promise<MyProfileResponse> {
    const profile = await this.authService.removeMyTwoFactorCredential(
      user,
      credentialId,
    );
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'PERFIL_2FA_DISPOSITIVO_ELIMINADO',
      recursoTipo: 'USUARIO',
      recursoId: user.sub,
      recursoNombre: user.username,
      detalle: { credentialId },
    });
    return profile;
  }
}
