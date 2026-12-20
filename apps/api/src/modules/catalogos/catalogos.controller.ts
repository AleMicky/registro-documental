import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../auth';
import { SeguridadAdminGuard } from '../seguridad';
import {
  CatalogosService,
  type ApplyPlantillaResult,
  type CorrelativoPreviewResponse,
  type CorrelativoSerieWithCounter,
  type RetencionAlertasResponse,
} from './catalogos.service';
import {
  AjustarContadorCorrelativoDto,
  ApplyPlantillaDto,
  CreateAreaDto,
  CreateCorrelativoSerieDto,
  CreateMetadatoCampoDto,
  CreatePlantillaDto,
  CreateTipoDocumentalDto,
  ListCatalogoQueryDto,
  ListMetadatosCamposQueryDto,
  PreviewCorrelativoQueryDto,
  UpdateAreaDto,
  UpdateCorrelativoSerieDto,
  UpdateMetadatoCampoDto,
  UpdatePlantillaDto,
  UpdateTipoDocumentalDto,
} from './dto/catalogos.dto';
import type { CatArea } from './entities/cat-area.entity';
import type { CatMetadatoCampo } from './entities/cat-metadato-campo.entity';
import type { CatPlantillaCarpeta } from './entities/cat-plantilla-carpeta.entity';
import type { CatTipoDocumental } from './entities/cat-tipo-documental.entity';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos')
export class CatalogosController {
  constructor(private readonly catalogosService: CatalogosService) {}

  // ==================== ÁREAS ====================

  @Get('areas')
  @ApiOperation({ summary: 'Listar catálogo de áreas / gerencias' })
  listAreas(@Query() query: ListCatalogoQueryDto): Promise<CatArea[]> {
    return this.catalogosService.listAreas(query.soloActivos ?? false);
  }

  @Post('areas')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear una nueva área / gerencia en el catálogo' })
  createArea(
    @Body() dto: CreateAreaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatArea> {
    return this.catalogosService.createArea(dto, user.username);
  }

  @Patch('areas/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar un área del catálogo' })
  updateArea(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAreaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatArea> {
    return this.catalogosService.updateArea(id, dto, user.username);
  }

  @Delete('areas/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un área del catálogo' })
  deleteArea(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.catalogosService.deleteArea(id, user.username);
  }

  // ==================== TIPOS DOCUMENTALES ====================

  @Get('tipos-documentales')
  @ApiOperation({ summary: 'Listar catálogo de tipos documentales y retención' })
  listTiposDocumentales(
    @Query() query: ListCatalogoQueryDto,
  ): Promise<CatTipoDocumental[]> {
    return this.catalogosService.listTiposDocumentales(
      query.soloActivos ?? false,
    );
  }

  @Get('tipos-documentales/:codigo/sugerir-codigo')
  @ApiOperation({
    summary:
      'Sugerir siguiente código documental correlativo según prefijo del tipo documental',
  })
  sugerirCodigo(
    @Param('codigo') codigo: string,
  ): Promise<{ codigoSugerido: string; prefijo: string; anio: number }> {
    return this.catalogosService.sugerirCodigo(codigo);
  }

  @Post('tipos-documentales')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear tipo documental con política de retención' })
  createTipoDocumental(
    @Body() dto: CreateTipoDocumentalDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatTipoDocumental> {
    return this.catalogosService.createTipoDocumental(dto, user.username);
  }

  @Patch('tipos-documentales/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar tipo documental y retención' })
  updateTipoDocumental(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTipoDocumentalDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatTipoDocumental> {
    return this.catalogosService.updateTipoDocumental(id, dto, user.username);
  }

  @Delete('tipos-documentales/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar tipo documental del catálogo' })
  deleteTipoDocumental(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.catalogosService.deleteTipoDocumental(id, user.username);
  }

  // ==================== ALERTAS DE RETENCIÓN ====================

  @Get('retencion/alertas')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Listar documentos vencidos o próximos a vencer según la política de retención de su tipo documental',
  })
  getRetencionAlertas(): Promise<RetencionAlertasResponse> {
    return this.catalogosService.getRetencionAlertas(90);
  }

  // ==================== PLANTILLAS DE CARPETAS ====================

  @Get('plantillas')
  @ApiOperation({ summary: 'Listar plantillas de estructura de carpetas y ACL' })
  listPlantillas(
    @Query() query: ListCatalogoQueryDto,
  ): Promise<CatPlantillaCarpeta[]> {
    return this.catalogosService.listPlantillas(query.soloActivos ?? false);
  }

  @Post('plantillas')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear una nueva plantilla de carpetas y ACL' })
  createPlantilla(
    @Body() dto: CreatePlantillaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatPlantillaCarpeta> {
    return this.catalogosService.createPlantilla(dto, user.username);
  }

  @Patch('plantillas/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar una plantilla de carpetas y ACL' })
  updatePlantilla(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlantillaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatPlantillaCarpeta> {
    return this.catalogosService.updatePlantilla(id, dto, user.username);
  }

  @Delete('plantillas/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una plantilla de carpetas' })
  deletePlantilla(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.catalogosService.deletePlantilla(id, user.username);
  }

  @Post('plantillas/:id/aplicar')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Aplicar recursivamente una plantilla de subcarpetas y permisos ACL sobre una carpeta de Alfresco',
  })
  applyPlantilla(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApplyPlantillaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ApplyPlantillaResult> {
    return this.catalogosService.applyPlantilla(id, dto, user.username);
  }

  // ==================== METADATOS DINÁMICOS ====================

  @Get('metadatos')
  @ApiOperation({
    summary:
      'Listar definiciones de metadatos dinámicos (globales o por tipo documental)',
  })
  listMetadatosCampos(
    @Query() query: ListMetadatosCamposQueryDto,
  ): Promise<CatMetadatoCampo[]> {
    return this.catalogosService.listMetadatosCampos(query);
  }

  @Post('metadatos')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear una nueva definición de campo de metadato' })
  createMetadatoCampo(
    @Body() dto: CreateMetadatoCampoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatMetadatoCampo> {
    return this.catalogosService.createMetadatoCampo(dto, user.username);
  }

  @Patch('metadatos/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar una definición de campo de metadato' })
  updateMetadatoCampo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMetadatoCampoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatMetadatoCampo> {
    return this.catalogosService.updateMetadatoCampo(id, dto, user.username);
  }

  @Delete('metadatos/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una definición de campo de metadato' })
  deleteMetadatoCampo(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.catalogosService.deleteMetadatoCampo(id, user.username);
  }

  // ==================== CORRELATIVOS INSTITUCIONALES ====================

  @Get('correlativos/preview')
  @ApiOperation({
    summary:
      'Previsualizar el próximo código correlativo sin consumir la secuencia',
  })
  previewCorrelativo(
    @Query() query: PreviewCorrelativoQueryDto,
  ): Promise<CorrelativoPreviewResponse> {
    return this.catalogosService.previewCorrelativo(query);
  }

  @Get('correlativos')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Listar series correlativas con contador vigente y próximo código',
  })
  listCorrelativosSeries(): Promise<CorrelativoSerieWithCounter[]> {
    return this.catalogosService.listCorrelativosSeries();
  }

  @Post('correlativos')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear una nueva serie correlativa' })
  createCorrelativoSerie(
    @Body() dto: CreateCorrelativoSerieDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CorrelativoSerieWithCounter> {
    return this.catalogosService.createCorrelativoSerie(dto, user.username);
  }

  @Patch('correlativos/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar una serie correlativa' })
  updateCorrelativoSerie(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCorrelativoSerieDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CorrelativoSerieWithCounter> {
    return this.catalogosService.updateCorrelativoSerie(id, dto, user.username);
  }

  @Post('correlativos/:id/ajustar-contador')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Ajustar manualmente el último número emitido de una serie para el período',
  })
  ajustarContadorCorrelativo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AjustarContadorCorrelativoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CorrelativoSerieWithCounter> {
    return this.catalogosService.ajustarContadorCorrelativo(
      id,
      dto,
      user.username,
    );
  }

  @Delete('correlativos/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una serie correlativa' })
  deleteCorrelativoSerie(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.catalogosService.deleteCorrelativoSerie(id, user.username);
  }
}
