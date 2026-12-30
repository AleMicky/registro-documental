import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import { DocumentosBusquedaService } from '../services/documentos-busqueda.service';
import { DocumentosValoresService } from '../services/documentos-valores.service';
import type { SearchDocumentosResponse } from '../types/documentos.types';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosBusquedaController {
  constructor(
    private readonly busquedaService: DocumentosBusquedaService,
    private readonly valoresService: DocumentosValoresService,
  ) {}

  @Get('buscar/campos')
  @ApiOperation({
    summary:
      'Claves de los metadatos que pide el formulario en los sitios del usuario',
  })
  listarCampos(@CurrentUser() user: AuthenticatedUser): Promise<string[]> {
    return this.valoresService.listarCampos(user);
  }

  @Get('buscar/valores/:clave')
  @ApiOperation({
    summary: 'Valores en uso de un metadato de tipo lista (para filtrar por él)',
  })
  listarValores(
    @Param('clave') clave: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<string[]> {
    return this.valoresService.listar(clave, user);
  }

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
