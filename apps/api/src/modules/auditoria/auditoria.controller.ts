import {
  Controller,
  Get,
  Header,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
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

  @Get('exportar')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({
    summary: 'Exportar la bitácora de auditoría filtrada en formato CSV (UTF-8 BOM para Excel)',
  })
  async exportCsv(
    @Query() query: ListAuditoriaQueryDto,
  ): Promise<StreamableFile> {
    const csv = await this.auditoriaService.exportCsv(query);
    const dateStamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    return new StreamableFile(Buffer.from(csv, 'utf-8'), {
      type: 'text/csv; charset=utf-8',
      disposition: `attachment; filename="auditoria-${dateStamp}.csv"`,
    });
  }
}
