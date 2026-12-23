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
import { CreateRolDto, ListRolesQueryDto, UpdateRolDto } from '../dto/rol.dto';
import { SeguridadAdminGuard } from '../guards/seguridad-admin.guard';
import { SeguridadService } from '../seguridad.service';
import type { SeguridadRol, SeguridadRolDetalle } from '../types/roles.types';

@ApiTags('Seguridad')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('seguridad')
export class SeguridadRolesController {
  constructor(
    private readonly seguridadService: SeguridadService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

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
}
