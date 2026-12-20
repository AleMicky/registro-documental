import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
  SyncUsuarioGruposDto,
  SyncUsuarioRolesDto,
  UpdateUsuarioDto,
} from './dto/usuario.dto';
import { SeguridadAdminGuard } from './guards/seguridad-admin.guard';
import { SeguridadService } from './seguridad.service';
import type {
  AlfrescoUsuariosPreviewResponse,
  ImportAlfrescoUsersResult,
  SeguridadAccesoResponse,
  SeguridadGrupo,
  SeguridadGrupoDetalle,
  SeguridadRol,
  SeguridadRolDetalle,
  SeguridadUsuario,
  SeguridadUsuarioDetalle,
} from './types/seguridad.types';

@ApiTags('Seguridad')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('seguridad')
export class SeguridadController {
  constructor(private readonly seguridadService: SeguridadService) {}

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
  createUsuario(
    @Body() dto: CreateUsuarioDto,
  ): Promise<SeguridadUsuarioDetalle> {
    return this.seguridadService.createUsuario(dto);
  }

  @Patch('usuarios/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Actualizar datos y estado de un usuario en Keycloak y sincronizar en Alfresco',
  })
  updateUsuario(
    @Param('id') id: string,
    @Body() dto: UpdateUsuarioDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<SeguridadUsuario> {
    return this.seguridadService.updateUsuario(id, dto, actor);
  }

  @Patch('usuarios/:id/password')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Restablecer la contraseña de un usuario en Keycloak y sincronizar en Alfresco',
  })
  resetUsuarioPassword(
    @Param('id') id: string,
    @Body() dto: ResetPasswordDto,
  ): Promise<{ ok: boolean; alfrescoSynced?: boolean }> {
    return this.seguridadService.resetUsuarioPassword(id, dto);
  }

  @Put('usuarios/:id/roles')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Sincronizar roles del realm asignados a un usuario' })
  syncUsuarioRoles(
    @Param('id') id: string,
    @Body() dto: SyncUsuarioRolesDto,
  ): Promise<SeguridadUsuarioDetalle> {
    return this.seguridadService.syncUsuarioRoles(id, dto);
  }

  @Put('usuarios/:id/grupos')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Sincronizar grupos asignados a un usuario' })
  syncUsuarioGrupos(
    @Param('id') id: string,
    @Body() dto: SyncUsuarioGruposDto,
  ): Promise<SeguridadUsuarioDetalle> {
    return this.seguridadService.syncUsuarioGrupos(id, dto);
  }

  @Delete('usuarios/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un usuario de Keycloak' })
  deleteUsuario(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    return this.seguridadService.deleteUsuario(id, actor);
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
  createRol(@Body() dto: CreateRolDto): Promise<SeguridadRol> {
    return this.seguridadService.createRol(dto);
  }

  @Patch('roles/:name')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar la descripción de un rol en Keycloak' })
  updateRol(
    @Param('name') name: string,
    @Body() dto: UpdateRolDto,
  ): Promise<SeguridadRol> {
    return this.seguridadService.updateRol(name, dto);
  }

  @Delete('roles/:name')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un rol de Keycloak' })
  deleteRol(@Param('name') name: string): Promise<void> {
    return this.seguridadService.deleteRol(name);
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
  createGrupo(@Body() dto: CreateGrupoDto): Promise<SeguridadGrupoDetalle> {
    return this.seguridadService.createGrupo(dto);
  }

  @Patch('grupos/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Renombrar un grupo en Keycloak' })
  updateGrupo(
    @Param('id') id: string,
    @Body() dto: UpdateGrupoDto,
  ): Promise<SeguridadGrupo> {
    return this.seguridadService.updateGrupo(id, dto);
  }

  @Put('grupos/:id/roles')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Sincronizar roles heredados por un grupo' })
  syncGrupoRoles(
    @Param('id') id: string,
    @Body() dto: SyncGrupoRolesDto,
  ): Promise<SeguridadGrupoDetalle> {
    return this.seguridadService.syncGrupoRoles(id, dto);
  }

  @Post('grupos/:id/miembros')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Agregar uno o más usuarios como miembros del grupo' })
  addGrupoMiembros(
    @Param('id') id: string,
    @Body() dto: AddGrupoMiembrosDto,
  ): Promise<SeguridadGrupoDetalle> {
    return this.seguridadService.addGrupoMiembros(id, dto);
  }

  @Delete('grupos/:id/miembros/:userId')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar un usuario de un grupo' })
  removeGrupoMiembro(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ): Promise<void> {
    return this.seguridadService.removeGrupoMiembro(id, userId);
  }

  @Delete('grupos/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Eliminar un grupo de Keycloak y sincronizar su eliminación en Alfresco',
  })
  deleteGrupo(@Param('id') id: string): Promise<void> {
    return this.seguridadService.deleteGrupo(id);
  }

  // ==================== SINCRONIZACIÓN / IMPORTACIÓN ALFRESCO ====================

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
  importarUsuariosAlfresco(
    @Body() dto: ImportAlfrescoUsersDto,
  ): Promise<ImportAlfrescoUsersResult> {
    return this.seguridadService.importarUsuariosAlfresco(dto);
  }
}
