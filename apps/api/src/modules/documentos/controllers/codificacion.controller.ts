import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import {
  PreviewCodigoQueryDto,
  type PreviewCodigoResponse,
} from '../dto/codificacion.dto';
import { CodificacionService } from '../services/codificacion.service';

@ApiTags('Documentos')
@Protected()
@Controller('documentos/codificacion')
export class CodificacionController {
  constructor(private readonly codificacionService: CodificacionService) {}

  @Get('preview')
  @ApiOperation({
    summary:
      'Previsualizar código documental institucional (EC-PRY-PPP-ETEE-ESP-TD-NNN-RV00)',
  })
  preview(
    @Query() query: PreviewCodigoQueryDto,
  ): Promise<PreviewCodigoResponse> {
    return this.codificacionService.previewCodigo(query);
  }
}
