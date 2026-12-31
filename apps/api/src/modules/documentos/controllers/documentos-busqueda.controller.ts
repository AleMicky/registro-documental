import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import { FragmentosBusquedaQueryDto } from '../dto/fragmentos-busqueda.dto';
import { DocumentosBusquedaService } from '../services/documentos-busqueda.service';
import { DocumentosConteosService } from '../services/documentos-conteos.service';
import { DocumentosFragmentosService } from '../services/documentos-fragmentos.service';
import { DocumentosValoresService } from '../services/documentos-valores.service';
import type {
  ConteosBusqueda,
  FragmentosBusqueda,
  SearchDocumentosResponse,
  SitioBusqueda,
} from '../types/documentos.types';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosBusquedaController {
  constructor(
    private readonly busquedaService: DocumentosBusquedaService,
    private readonly conteosService: DocumentosConteosService,
    private readonly valoresService: DocumentosValoresService,
    private readonly fragmentosService: DocumentosFragmentosService,
  ) {}

  @Get('buscar/sitios')
  @ApiOperation({
    summary:
      'Sitios del usuario con los metadatos que pide su formulario (para filtrar)',
  })
  listarSitios(@CurrentUser() user: AuthenticatedUser): Promise<SitioBusqueda[]> {
    return this.valoresService.listarSitios(user);
  }

  @Get('buscar/conteos')
  @ApiOperation({
    summary: 'Documentos por cada opción de los filtros, con la búsqueda actual',
  })
  contar(
    @Query() query: BuscarDocumentosQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ConteosBusqueda> {
    return this.conteosService.contar(query, user);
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

  @Get('buscar/fragmentos')
  @ApiOperation({
    summary: 'Fragmentos del contenido donde aparece el texto buscado',
  })
  listarFragmentos(
    @Query() { q, nodos }: FragmentosBusquedaQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FragmentosBusqueda> {
    return this.fragmentosService.listar(q, nodos.split(','), user);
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
