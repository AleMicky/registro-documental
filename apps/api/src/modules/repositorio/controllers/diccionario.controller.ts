import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AlfrescoDictionaryClass } from '../../../integrations/alfresco';
import { KeycloakJwtGuard } from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import { DiccionarioService } from '../services/diccionario.service';

@ApiTags('Repositorio (Diccionario)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/diccionario')
export class DiccionarioController {
  constructor(private readonly service: DiccionarioService) {}

  @Get('tipos')
  @ApiOperation({ summary: 'Listar tipos activos del diccionario de Alfresco' })
  listDictionaryTypes(): Promise<AlfrescoDictionaryClass[]> {
    return this.service.listDictionaryTypes();
  }

  @Get('aspectos')
  @ApiOperation({ summary: 'Listar aspectos activos del diccionario de Alfresco' })
  listDictionaryAspects(): Promise<AlfrescoDictionaryClass[]> {
    return this.service.listDictionaryAspects();
  }
}
