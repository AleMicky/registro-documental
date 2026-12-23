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
import { AuditoriaService } from '../../auditoria';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { ResetTwoFactorDto } from '../dto/usuario.dto';
import { SeguridadAdminGuard } from '../guards/seguridad-admin.guard';
import { SeguridadService } from '../seguridad.service';
import type {
  ResetUsuarioTwoFactorResult,
  SeguridadUsuarioTwoFactorStatus,
} from '../types/usuarios.types';

@ApiTags('Seguridad')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('seguridad')
export class SeguridadTwoFactorController {
  constructor(
    private readonly seguridadService: SeguridadService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  @Get('usuarios/:id/2fa')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Consultar el estado de doble factor (2FA/OTP) de un usuario en Keycloak',
  })
  getUsuarioTwoFactorStatus(
    @Param('id') id: string,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    return this.seguridadService.getUsuarioTwoFactorStatus(id);
  }

  @Post('usuarios/:id/2fa/exigir')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Exigir al usuario configurar 2FA (agrega acción requerida CONFIGURE_TOTP)',
  })
  async requireUsuarioTwoFactor(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const status = await this.seguridadService.requireUsuarioTwoFactor(id);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_2FA_EXIGIDO',
      recursoTipo: 'USUARIO',
      recursoId: id,
      recursoNombre: status.username,
      detalle: { setupRequired: status.setupRequired },
    });
    return status;
  }

  @Delete('usuarios/:id/2fa/exigir')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Quitar la exigencia pendiente de configurar 2FA (CONFIGURE_TOTP)',
  })
  async clearRequireUsuarioTwoFactor(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const status = await this.seguridadService.clearRequireUsuarioTwoFactor(id);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_2FA_REQUISITO_REMOVIDO',
      recursoTipo: 'USUARIO',
      recursoId: id,
      recursoNombre: status.username,
      detalle: { setupRequired: status.setupRequired },
    });
    return status;
  }

  @Delete('usuarios/:id/2fa')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Restablecer (eliminar) las credenciales OTP de un usuario en Keycloak',
  })
  async resetUsuarioTwoFactor(
    @Param('id') id: string,
    @Body() dto: ResetTwoFactorDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ResetUsuarioTwoFactorResult> {
    const result = await this.seguridadService.resetUsuarioTwoFactor(id, dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_2FA_RESTABLECIDO',
      recursoTipo: 'USUARIO',
      recursoId: id,
      recursoNombre: result.status.username,
      detalle: {
        removedCount: result.removedCount,
        requireSetup: dto?.requireSetup ?? false,
      },
    });
    return result;
  }
}
