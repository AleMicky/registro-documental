import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import type {
  PermisoAccion,
  PermisosEfectivos,
} from '../dto/permisos-granulares.dto';
import { SeguridadAdminGuard } from '../guards/seguridad-admin.guard';
import { PermisosGranularesService } from '../services/permisos-granulares.service';

@ApiTags('Seguridad')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('seguridad/permisos')
export class PermisosGranularesController {
  constructor(private readonly service: PermisosGranularesService) {}

  @Get('mis-permisos')
  @ApiOperation({
    summary:
      'Resolver permisos efectivos directamente desde los roles JWT de Keycloak',
  })
  getMisPermisos(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PermisosEfectivos> {
    return this.service.resolverPermisosEfectivos(user);
  }

  @Get('mapeo-roles')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Consultar mapeo de acciones documentales a roles de Keycloak',
  })
  getRoleMapping(): Record<PermisoAccion, string> {
    return this.service.getRoleMapping();
  }

  @Post('inicializar-roles-keycloak')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Crear en Keycloak los 7 roles granulares de permisos si aún no existen',
  })
  inicializarRoles(): Promise<{ creados: string[]; existentes: string[] }> {
    return this.service.inicializarRolesEnKeycloak();
  }
}
