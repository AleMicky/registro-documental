import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AlfrescoNodeList } from '../../../integrations/alfresco';
import { KeycloakJwtGuard } from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import { BusquedaAftsQueryDto } from '../dto/busqueda-afts.dto';
import { BusquedaAftsService } from '../services/busqueda-afts.service';

@ApiTags('Repositorio (Búsqueda AFTS)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/busqueda')
export class BusquedaAftsController {
  constructor(private readonly service: BusquedaAftsService) {}

  @Get()
  @ApiOperation({
    summary: 'Ejecutar búsqueda administrativa AFTS directa en Alfresco/OpenSearch',
  })
  search(@Query() query: BusquedaAftsQueryDto): Promise<AlfrescoNodeList> {
    return this.service.search(query);
  }
}
