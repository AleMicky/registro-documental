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
import { AuditoriaService } from '../../auditoria';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import {
  AddGrupoMiembrosDto,
  CreateGrupoDto,
  ListGruposQueryDto,
  SyncGrupoRolesDto,
  UpdateGrupoDto,
} from '../dto/grupo.dto';
import { DirectorioExternoGuard } from '../guards/directorio-externo.guard';
import { SeguridadAdminGuard } from '../guards/seguridad-admin.guard';
import { SeguridadService } from '../seguridad.service';
import type {
  SeguridadGrupo,
  SeguridadGrupoDetalle,
} from '../types/grupos.types';

@ApiTags('Seguridad')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('seguridad')
export class SeguridadGruposController {
  constructor(
    private readonly seguridadService: SeguridadService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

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
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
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
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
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
    const updated = await this.seguridadService.syncGrupoRoles(id, dto, actor);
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
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
  @ApiOperation({
    summary: 'Agregar uno o más usuarios como miembros del grupo',
  })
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
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar un usuario de un grupo' })
  async removeGrupoMiembro(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    await this.seguridadService.removeGrupoMiembro(id, userId, actor);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'GRUPO_MIEMBRO_REMOVIDO',
      recursoTipo: 'GRUPO',
      recursoId: id,
      detalle: { userId },
    });
  }

  @Delete('grupos/:id')
  @UseGuards(SeguridadAdminGuard, DirectorioExternoGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Eliminar un grupo de Keycloak y sincronizar su eliminación en Alfresco',
  })
  async deleteGrupo(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    await this.seguridadService.deleteGrupo(id, actor);
    await this.auditoriaService?.registrar({
      usuario: actor.username,
      accion: 'GRUPO_ELIMINADO',
      recursoTipo: 'GRUPO',
      recursoId: id,
    });
  }
}
