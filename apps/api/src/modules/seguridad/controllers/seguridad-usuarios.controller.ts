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
import type { PaginatedResponse } from '../../../common';
import { AuditoriaService } from '../../auditoria';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import {
  CreateUsuarioDto,
  ListUsuariosQueryDto,
  ResetPasswordDto,
  SyncUsuarioGruposDto,
  SyncUsuarioRolesDto,
  UpdateUsuarioDto,
} from '../dto/usuario.dto';
import { DirectorioExternoGuard } from '../guards/directorio-externo.guard';
import { SeguridadAdminGuard } from '../guards/seguridad-admin.guard';
import { SeguridadService } from '../seguridad.service';
import type {
  SeguridadUsuario,
  SeguridadUsuarioDetalle,
} from '../types/usuarios.types';

@ApiTags('Seguridad')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('seguridad')
export class SeguridadUsuariosController {
  constructor(
    private readonly seguridadService: SeguridadService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  // ==================== USUARIOS ====================

  @Get('usuarios')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Listar usuarios de Keycloak con paginación y filtros',
  })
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
  getUsuarioDetalle(@Param('id') id: string): Promise<SeguridadUsuarioDetalle> {
    return this.seguridadService.getUsuarioDetalle(id);
  }

  @Post('usuarios')
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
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
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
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
      detalle: {
        enabled: updated.enabled,
        alfrescoSynced: updated.alfrescoSynced,
      },
    });
    return updated;
  }

  @Patch('usuarios/:id/password')
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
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
      detalle: {
        temporary: dto.temporary ?? false,
        alfrescoSynced: res.alfrescoSynced,
      },
    });
    return res;
  }

  @Put('usuarios/:id/roles')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Sincronizar roles del realm asignados a un usuario',
  })
  async syncUsuarioRoles(
    @Param('id') id: string,
    @Body() dto: SyncUsuarioRolesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioDetalle> {
    const updated = await this.seguridadService.syncUsuarioRoles(
      id,
      dto,
      actor,
    );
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
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
  @ApiOperation({ summary: 'Sincronizar grupos asignados a un usuario' })
  async syncUsuarioGrupos(
    @Param('id') id: string,
    @Body() dto: SyncUsuarioGruposDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioDetalle> {
    const updated = await this.seguridadService.syncUsuarioGrupos(
      id,
      dto,
      actor,
    );
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'USUARIO_GRUPOS_ACTUALIZADOS',
      recursoTipo: 'USUARIO',
      recursoId: updated.id,
      recursoNombre: updated.username,
      detalle: {
        groupIds: dto.groupIds,
        alfrescoSynced: updated.alfrescoSynced,
      },
    });
    return updated;
  }

  @Delete('usuarios/:id')
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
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
}
