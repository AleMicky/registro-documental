import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import { DocumentosBusquedaService } from '../services/documentos-busqueda.service';
import type { SearchDocumentosResponse } from '../types/documentos.types';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosBusquedaController {
  constructor(private readonly busquedaService: DocumentosBusquedaService) {}

  @Get('buscar')
  @ApiOperation({
    summary:
      'Búsqueda global full-text (OCR / OpenSearch en Alfresco) combinada con filtros de ficha documental',
  })
  buscar(
    @Query() query: BuscarDocumentosQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SearchDocumentosResponse> {
    return this.busquedaService.buscar(query, user);
  }
}
