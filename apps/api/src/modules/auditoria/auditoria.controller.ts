import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { PaginatedResponse } from '../../common';
import { KeycloakJwtGuard } from '../auth';
import { SeguridadAdminGuard } from '../seguridad';
import { AuditoriaService } from './auditoria.service';
import { ListAuditoriaQueryDto } from './dto/auditoria.dto';
import type { AuditoriaLog } from './entities/auditoria-log.entity';

@ApiTags('Auditoría')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  @ApiOperation({
    summary: 'Consultar bitácora de auditoría institucional (paginada y filtrable)',
  })
  findAll(
    @Query() query: ListAuditoriaQueryDto,
  ): Promise<PaginatedResponse<AuditoriaLog>> {
    return this.auditoriaService.findAll(query);
  }
}
