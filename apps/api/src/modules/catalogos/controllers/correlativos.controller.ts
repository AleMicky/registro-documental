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
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  AjustarContadorCorrelativoDto,
  CreateCorrelativoSerieDto,
  PreviewCorrelativoQueryDto,
  UpdateCorrelativoSerieDto,
} from '../dto/correlativos.dto';
import { CorrelativosService } from '../services/correlativos.service';
import type {
  CorrelativoPreviewResponse,
  CorrelativoSerieWithCounter,
} from '../types/correlativos.types';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/correlativos')
export class CorrelativosController {
  constructor(private readonly correlativosService: CorrelativosService) {}

  @Get('preview')
  @ApiOperation({
    summary:
      'Previsualizar el próximo código correlativo sin consumir la secuencia',
  })
  previewCorrelativo(
    @Query() query: PreviewCorrelativoQueryDto,
  ): Promise<CorrelativoPreviewResponse> {
    return this.correlativosService.previewCorrelativo(query);
  }

  @Get()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Listar series correlativas con contador vigente y próximo código',
  })
  listCorrelativosSeries(): Promise<CorrelativoSerieWithCounter[]> {
    return this.correlativosService.listCorrelativosSeries();
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear una nueva serie correlativa' })
  createCorrelativoSerie(
    @Body() dto: CreateCorrelativoSerieDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CorrelativoSerieWithCounter> {
    return this.correlativosService.createCorrelativoSerie(dto, user.username);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar una serie correlativa' })
  updateCorrelativoSerie(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCorrelativoSerieDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CorrelativoSerieWithCounter> {
    return this.correlativosService.updateCorrelativoSerie(
      id,
      dto,
      user.username,
    );
  }

  @Post(':id/ajustar-contador')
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
    return this.correlativosService.ajustarContadorCorrelativo(
      id,
      dto,
      user.username,
    );
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una serie correlativa' })
  deleteCorrelativoSerie(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.correlativosService.deleteCorrelativoSerie(id, user.username);
  }
}
