import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Optional,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { PaginatedResponse } from '../../common';
import type { KeycloakHealthStatus } from '../../integrations/keycloak';
import { AuditoriaService } from '../auditoria';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../auth';
import { ImportAlfrescoUsersDto } from './dto/alfresco-sync.dto';
import {
  AddGrupoMiembrosDto,
  CreateGrupoDto,
  ListGruposQueryDto,
  SyncGrupoRolesDto,
  UpdateGrupoDto,
} from './dto/grupo.dto';
import { CreateRolDto, ListRolesQueryDto, UpdateRolDto } from './dto/rol.dto';
import {
  CreateUsuarioDto,
  ListUsuariosQueryDto,
  ResetPasswordDto,
  ResetTwoFactorDto,
  SyncUsuarioGruposDto,
  SyncUsuarioRolesDto,
  UpdateUsuarioDto,
} from './dto/usuario.dto';
import { SeguridadAdminGuard } from './guards/seguridad-admin.guard';
import { SeguridadService } from './seguridad.service';
import type { SeguridadAccesoResponse } from './types/acceso.types';
import type {
  AlfrescoUsuariosPreviewResponse,
  ImportAlfrescoUsersResult,
  ReconciliacionEjecutarResult,
  ReconciliacionPreviewResponse,
} from './types/alfresco-sync.types';
import type {
  SeguridadGrupo,
  SeguridadGrupoDetalle,
} from './types/grupos.types';
import type { SeguridadRol, SeguridadRolDetalle } from './types/roles.types';
import type {
  ResetUsuarioTwoFactorResult,
  SeguridadUsuario,
  SeguridadUsuarioDetalle,
  SeguridadUsuarioTwoFactorStatus,
} from './types/usuarios.types';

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
  getMiAcceso(
    @CurrentUser() user: AuthenticatedUser,
  ): SeguridadAccesoResponse {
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

  // ==================== USUARIOS ====================

  @Get('usuarios')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Listar usuarios de Keycloak con paginación y filtros' })
  listUsuarios(
    @Query() query: ListUsuariosQueryDto,
  ): Promise<PaginatedResponse<SeguridadUsuario>> {
    return this.seguridadService.listUsuarios(query);
  }

  @Get('usuarios/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Obtener detalle de un usuario incluyendo sus roles y grupos',
  })
  getUsuarioDetalle(
    @Param('id') id: string,
  ): Promise<SeguridadUsuarioDetalle> {
    return this.seguridadService.getUsuarioDetalle(id);
  }

  @Post('usuarios')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Crear un usuario en Keycloak con contraseña, roles, grupos y aprovisionamiento opcional en Alfresco',
  })
  async createUsuario(
    @Body() dto: CreateUsuarioDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioDetalle> {
    const created = await this.seguridadService.createUsuario(dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_CREADO',
      recursoTipo: 'USUARIO',
      recursoId: created.id,
      recursoNombre: created.username,
      detalle: { alfrescoSynced: created.alfrescoSynced, roles: dto.roles },
    });
    return created;
  }

  @Patch('usuarios/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Actualizar datos y estado de un usuario en Keycloak y sincronizar en Alfresco',
  })
  async updateUsuario(
    @Param('id') id: string,
    @Body() dto: UpdateUsuarioDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuario> {
    const updated = await this.seguridadService.updateUsuario(id, dto, actor);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_ACTUALIZADO',
      recursoTipo: 'USUARIO',
      recursoId: updated.id,
      recursoNombre: updated.username,
      detalle: { enabled: updated.enabled, alfrescoSynced: updated.alfrescoSynced },
    });
    return updated;
  }

  @Patch('usuarios/:id/password')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Restablecer la contraseña de un usuario en Keycloak y sincronizar en Alfresco',
  })
  async resetUsuarioPassword(
    @Param('id') id: string,
    @Body() dto: ResetPasswordDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: boolean; alfrescoSynced?: boolean }> {
    const res = await this.seguridadService.resetUsuarioPassword(id, dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_PASSWORD_RESET',
      recursoTipo: 'USUARIO',
      recursoId: id,
      detalle: { temporary: dto.temporary ?? false, alfrescoSynced: res.alfrescoSynced },
    });
    return res;
  }

  @Get('usuarios/:id/2fa')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Consultar el estado de doble factor (2FA/OTP) de un usuario en Keycloak',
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
    summary: 'Exigir al usuario configurar 2FA (agrega acción requerida CONFIGURE_TOTP)',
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

  @Put('usuarios/:id/roles')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Sincronizar roles del realm asignados a un usuario' })
  async syncUsuarioRoles(
    @Param('id') id: string,
    @Body() dto: SyncUsuarioRolesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioDetalle> {
    const updated = await this.seguridadService.syncUsuarioRoles(id, dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_ROLES_ACTUALIZADOS',
      recursoTipo: 'USUARIO',
      recursoId: updated.id,
      recursoNombre: updated.username,
      detalle: { roles: dto.roles },
    });
    return updated;
  }

  @Put('usuarios/:id/grupos')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Sincronizar grupos asignados a un usuario' })
  async syncUsuarioGrupos(
    @Param('id') id: string,
    @Body() dto: SyncUsuarioGruposDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioDetalle> {
    const updated = await this.seguridadService.syncUsuarioGrupos(id, dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_GRUPOS_ACTUALIZADOS',
      recursoTipo: 'USUARIO',
      recursoId: updated.id,
      recursoNombre: updated.username,
      detalle: { groupIds: dto.groupIds, alfrescoSynced: updated.alfrescoSynced },
    });
    return updated;
  }

  @Delete('usuarios/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un usuario de Keycloak' })
  async deleteUsuario(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    await this.seguridadService.deleteUsuario(id, actor);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_ELIMINADO',
      recursoTipo: 'USUARIO',
      recursoId: id,
    });
  }

  // ==================== ROLES ====================

  @Get('roles')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Listar roles del realm en Keycloak' })
  listRoles(@Query() query: ListRolesQueryDto): Promise<SeguridadRol[]> {
    return this.seguridadService.listRoles(query);
  }

  @Get('roles/:name')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Obtener detalle de un rol y los usuarios que lo poseen',
  })
  getRolDetalle(@Param('name') name: string): Promise<SeguridadRolDetalle> {
    return this.seguridadService.getRolDetalle(name);
  }

  @Post('roles')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear un nuevo rol de realm en Keycloak' })
  async createRol(
    @Body() dto: CreateRolDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadRol> {
    const created = await this.seguridadService.createRol(dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'ROL_CREADO',
      recursoTipo: 'ROL',
      recursoId: created.id,
      recursoNombre: created.name,
    });
    return created;
  }

  @Patch('roles/:name')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar la descripción de un rol en Keycloak' })
  async updateRol(
    @Param('name') name: string,
    @Body() dto: UpdateRolDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadRol> {
    const updated = await this.seguridadService.updateRol(name, dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'ROL_ACTUALIZADO',
      recursoTipo: 'ROL',
      recursoId: updated.id,
      recursoNombre: updated.name,
    });
    return updated;
  }

  @Delete('roles/:name')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un rol de Keycloak' })
  async deleteRol(
    @Param('name') name: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    await this.seguridadService.deleteRol(name);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'ROL_ELIMINADO',
      recursoTipo: 'ROL',
      recursoNombre: name,
    });
  }

  // ==================== GRUPOS ====================

  @Get('grupos')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Listar grupos y subgrupos de Keycloak' })
  listGrupos(@Query() query: ListGruposQueryDto): Promise<SeguridadGrupo[]> {
    return this.seguridadService.listGrupos(query);
  }

  @Get('grupos/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Obtener detalle de un grupo con sus miembros y roles heredados',
  })
  getGrupoDetalle(@Param('id') id: string): Promise<SeguridadGrupoDetalle> {
    return this.seguridadService.getGrupoDetalle(id);
  }

  @Post('grupos')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear un grupo raíz o subgrupo en Keycloak' })
  async createGrupo(
    @Body() dto: CreateGrupoDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadGrupoDetalle> {
    const created = await this.seguridadService.createGrupo(dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'GRUPO_CREADO',
      recursoTipo: 'GRUPO',
      recursoId: created.id,
      recursoNombre: created.name,
      detalle: { alfrescoGroupId: created.alfrescoGroupId },
    });
    return created;
  }

  @Patch('grupos/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Renombrar un grupo en Keycloak' })
  async updateGrupo(
    @Param('id') id: string,
    @Body() dto: UpdateGrupoDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadGrupo> {
    const updated = await this.seguridadService.updateGrupo(id, dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'GRUPO_ACTUALIZADO',
      recursoTipo: 'GRUPO',
      recursoId: updated.id,
      recursoNombre: updated.name,
      detalle: { alfrescoGroupId: updated.alfrescoGroupId },
    });
    return updated;
  }

  @Put('grupos/:id/roles')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Sincronizar roles heredados por un grupo' })
  async syncGrupoRoles(
    @Param('id') id: string,
    @Body() dto: SyncGrupoRolesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadGrupoDetalle> {
    const updated = await this.seguridadService.syncGrupoRoles(id, dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'GRUPO_ROLES_ACTUALIZADOS',
      recursoTipo: 'GRUPO',
      recursoId: updated.id,
      recursoNombre: updated.name,
      detalle: { roles: dto.roles },
    });
    return updated;
  }

  @Post('grupos/:id/miembros')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Agregar uno o más usuarios como miembros del grupo' })
  async addGrupoMiembros(
    @Param('id') id: string,
    @Body() dto: AddGrupoMiembrosDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadGrupoDetalle> {
    const updated = await this.seguridadService.addGrupoMiembros(id, dto);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'GRUPO_MIEMBROS_AGREGADOS',
      recursoTipo: 'GRUPO',
      recursoId: updated.id,
      recursoNombre: updated.name,
      detalle: { count: dto.userIds.length },
    });
    return updated;
  }

  @Delete('grupos/:id/miembros/:userId')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar un usuario de un grupo' })
  async removeGrupoMiembro(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    await this.seguridadService.removeGrupoMiembro(id, userId);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'GRUPO_MIEMBRO_REMOVIDO',
      recursoTipo: 'GRUPO',
      recursoId: id,
      detalle: { userId },
    });
  }

  @Delete('grupos/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Eliminar un grupo de Keycloak y sincronizar su eliminación en Alfresco',
  })
  async deleteGrupo(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    await this.seguridadService.deleteGrupo(id);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'GRUPO_ELIMINADO',
      recursoTipo: 'GRUPO',
      recursoId: id,
    });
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
  @UseGuards(SeguridadAdminGuard)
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
