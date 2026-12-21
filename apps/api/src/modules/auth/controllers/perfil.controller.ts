import {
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
import { AuditoriaService } from '../../auditoria/auditoria.service';
import { CurrentUser } from '../decorators/current-user.decorator';
import { KeycloakJwtGuard } from '../guards/keycloak-jwt.guard';
import { PerfilService } from '../services/perfil.service';
import type { AuthenticatedUser } from '../types/auth.types';
import type { MyProfileResponse } from '../types/perfil.types';

@ApiTags('Auth')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('auth')
export class PerfilController {
  constructor(
    private readonly perfilService: PerfilService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  @Get('perfil')
  @ApiOperation({
    summary:
      'Retorna el perfil completo del usuario autenticado, sus grupos y su configuración 2FA',
  })
  getMyProfile(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyProfileResponse> {
    return this.perfilService.getMyProfile(user);
  }

  @Post('mi-2fa/solicitar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Activa la acción CONFIGURE_TOTP en la cuenta del usuario autenticado para configurar 2FA',
  })
  async requestMyTwoFactorSetup(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyProfileResponse> {
    const profile = await this.perfilService.requestMyTwoFactorSetup(user);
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
  @ApiOperation({
    summary:
      'Cancela la acción pendiente CONFIGURE_TOTP del usuario autenticado',
  })
  async cancelMyTwoFactorSetup(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyProfileResponse> {
    const profile = await this.perfilService.cancelMyTwoFactorSetup(user);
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
  @ApiOperation({
    summary:
      'Elimina un dispositivo autenticador OTP específico de la cuenta del usuario autenticado',
  })
  async removeMyTwoFactorCredential(
    @CurrentUser() user: AuthenticatedUser,
    @Param('credentialId') credentialId: string,
  ): Promise<MyProfileResponse> {
    const profile = await this.perfilService.removeMyTwoFactorCredential(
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
