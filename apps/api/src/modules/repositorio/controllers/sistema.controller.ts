import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { KeycloakJwtGuard } from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import { SistemaService } from '../services/sistema.service';
import type { RepositorioSistemaEstadoResponse } from '../types/repositorio.types';

@ApiTags('Repositorio (Administración Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/sistema')
export class SistemaController {
  constructor(private readonly sistemaService: SistemaService) {}

  @Get('estado')
  @ApiOperation({
    summary:
      'Consultar estado en vivo de PostgreSQL, Keycloak, Alfresco, OpenSearch y métricas de almacenamiento',
  })
  getSistemaEstado(): Promise<RepositorioSistemaEstadoResponse> {
    return this.sistemaService.getSistemaEstado();
  }
}
