import {
  Body,
  Controller,
  Get,
  Optional,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { KeycloakHealthStatus } from '../../integrations/keycloak';
import { AuditoriaService } from '../auditoria';
import { CurrentUser, KeycloakJwtGuard, type AuthenticatedUser } from '../auth';
import { ImportAlfrescoUsersDto } from './dto/alfresco-sync.dto';
import { DirectorioExternoGuard } from './guards/directorio-externo.guard';
import { SeguridadAdminGuard } from './guards/seguridad-admin.guard';
import { SeguridadService } from './seguridad.service';
import type { SeguridadAccesoResponse } from './types/acceso.types';
import type {
  AlfrescoUsuariosPreviewResponse,
  ImportAlfrescoUsersResult,
  ReconciliacionEjecutarResult,
  ReconciliacionPreviewResponse,
} from './types/alfresco-sync.types';
import type { SeguridadUsuarioTwoFactorStatus } from './types/usuarios.types';

@ApiTags('Seguridad')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('seguridad')
export class SeguridadController {
  constructor(
    private readonly seguridadService: SeguridadService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  @Get('mi-acceso')
  @ApiOperation({
    summary:
      'Retorna el perfil, roles y nivel de acceso administrativo del usuario autenticado',
  })
  getMiAcceso(@CurrentUser() user: AuthenticatedUser): SeguridadAccesoResponse {
    return this.seguridadService.getMiAcceso(user);
  }

  @Get('mi-2fa')
  @ApiOperation({
    summary:
      'Retorna el estado de doble factor (2FA/OTP) del usuario autenticado y la URL de Keycloak Account',
  })
  getMiTwoFactorStatus(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    return this.seguridadService.getMiTwoFactorStatus(user);
  }

  @Get('health')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Verifica conectividad y permisos contra Keycloak Admin API',
  })
  checkHealth(): Promise<KeycloakHealthStatus> {
    return this.seguridadService.checkHealth();
  }

  // ==================== SINCRONIZACIÓN / IMPORTACIÓN / RECONCILIACIÓN ALFRESCO ====================

  @Get('alfresco/usuarios')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Listar usuarios existentes en Alfresco indicando cuáles ya existen en Keycloak o están pendientes de importar',
  })
  listAlfrescoUsuariosParaImportar(): Promise<AlfrescoUsuariosPreviewResponse> {
    return this.seguridadService.listAlfrescoUsuariosParaImportar();
  }

  @Post('alfresco/importar-usuarios')
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
  @ApiOperation({
    summary:
      'Importar usuarios existentes de Alfresco hacia Keycloak (con roles y grupos organizacionales opcionales)',
  })
  async importarUsuariosAlfresco(
    @Body() dto: ImportAlfrescoUsersDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ImportAlfrescoUsersResult> {
    const result = await this.seguridadService.importarUsuariosAlfresco(dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIOS_IMPORTADOS_ALFRESCO',
      recursoTipo: 'USUARIO',
      detalle: {
        importedCount: result.importedCount,
        skippedCount: result.skippedCount,
        failedCount: result.failedCount,
      },
    });
    return result;
  }

  @Get('reconciliacion')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Diagnosticar desincronizaciones de usuarios, estados y grupos entre Keycloak y Alfresco',
  })
  getReconciliacion(): Promise<ReconciliacionPreviewResponse> {
    return this.seguridadService.getReconciliacion();
  }

  @Post('reconciliacion/ejecutar')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Reparar en lote usuarios, estados y grupos desfasados entre Keycloak y Alfresco',
  })
  async ejecutarReconciliacion(
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ReconciliacionEjecutarResult> {
    const result = await this.seguridadService.ejecutarReconciliacion();
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'RECONCILIACION_EJECUTADA',
      recursoTipo: 'RECONCILIACION',
      detalle: {
        repairedUsers: result.repairedUsers,
        repairedGroups: result.repairedGroups,
        repairedMemberships: result.repairedMemberships,
        failedCount: result.failedCount,
      },
    });
    return result;
  }
}
