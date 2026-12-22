import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import {
  PreviewCodigoDinamicoDto,
  type PreviewCodigoDinamicoResponse,
  PreviewCodigoQueryDto,
  type PreviewCodigoResponse,
} from '../dto/codificacion.dto';
import { CodificacionDinamicaService } from '../services/codificacion-dinamica.service';
import { CodificacionService } from '../services/codificacion.service';

@ApiTags('Documentos')
@Protected()
@Controller('documentos/codificacion')
export class CodificacionController {
  constructor(
    private readonly codificacionService: CodificacionService,
    private readonly codificacionDinamicaService: CodificacionDinamicaService,
  ) {}

  @Get('preview')
  @ApiOperation({
    summary:
      'Previsualizar código documental institucional (compatibilidad directa)',
  })
  preview(
    @Query() query: PreviewCodigoQueryDto,
  ): Promise<PreviewCodigoResponse> {
    return this.codificacionService.previewCodigo(query);
  }

  @Post('preview-dinamico')
  @ApiOperation({
    summary:
      'Previsualizar código documental automático según el esquema configurable activo y metadatos',
  })
  previewDinamico(
    @Body() dto: PreviewCodigoDinamicoDto,
  ): Promise<PreviewCodigoDinamicoResponse> {
    return this.codificacionDinamicaService.previewDinamico(dto.valores ?? {}, {
      folderId: dto.folderId,
      esquemaId: dto.esquemaId,
    });
  }
}
