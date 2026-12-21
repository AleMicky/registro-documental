import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { KeycloakJwtGuard } from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import { AutoridadesService } from '../services/autoridades.service';
import type { RepositorioAutoridadesResponse } from '../types/repositorio.types';

@ApiTags('Repositorio (Administración Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/autoridades')
export class AutoridadesController {
  constructor(private readonly autoridadesService: AutoridadesService) {}

  @Get()
  @ApiOperation({
    summary:
      'Listar grupos y usuarios disponibles en Alfresco para asignar permisos',
  })
  listAutoridades(): Promise<RepositorioAutoridadesResponse> {
    return this.autoridadesService.listAutoridades();
  }
}
