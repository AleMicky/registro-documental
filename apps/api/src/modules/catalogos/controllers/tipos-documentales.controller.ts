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
import { ListCatalogoQueryDto } from '../dto/common.dto';
import {
  CreateTipoDocumentalDto,
  UpdateTipoDocumentalDto,
} from '../dto/tipos-documentales.dto';
import type { CatTipoDocumental } from '../entities/cat-tipo-documental.entity';
import { TiposDocumentalesService } from '../services/tipos-documentales.service';
import type {
  RetencionAlertasResponse,
  SugerirCodigoResponse,
} from '../types/tipos-documentales.types';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos')
export class TiposDocumentalesController {
  constructor(
    private readonly tiposDocumentalesService: TiposDocumentalesService,
  ) {}

  @Get('tipos-documentales')
  @ApiOperation({
    summary: 'Listar catálogo de tipos documentales y retención',
  })
  listTiposDocumentales(
    @Query() query: ListCatalogoQueryDto,
  ): Promise<CatTipoDocumental[]> {
    return this.tiposDocumentalesService.listTiposDocumentales(
      query.soloActivos ?? false,
      query.siteId,
    );
  }

  @Get('tipos-documentales/:codigo/sugerir-codigo')
  @ApiOperation({
    summary:
      'Sugerir siguiente código documental correlativo según prefijo del tipo documental',
  })
  sugerirCodigo(
    @Param('codigo') codigo: string,
  ): Promise<SugerirCodigoResponse> {
    return this.tiposDocumentalesService.sugerirCodigo(codigo);
  }

  @Post('tipos-documentales')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear tipo documental con política de retención' })
  createTipoDocumental(
    @Body() dto: CreateTipoDocumentalDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatTipoDocumental> {
    return this.tiposDocumentalesService.createTipoDocumental(
      dto,
      user.username,
    );
  }

  @Patch('tipos-documentales/:id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar tipo documental y retención' })
  updateTipoDocumental(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTipoDocumentalDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatTipoDocumental> {
    return this.tiposDocumentalesService.updateTipoDocumental(
      id,
      dto,
      user.username,
    );
  }

  @Delete('tipos-documentales/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar tipo documental del catálogo' })
  deleteTipoDocumental(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.tiposDocumentalesService.deleteTipoDocumental(
      id,
      user.username,
    );
  }

  @Get('retencion/alertas')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Listar documentos vencidos o próximos a vencer según la política de retención de su tipo documental',
  })
  getRetencionAlertas(): Promise<RetencionAlertasResponse> {
    return this.tiposDocumentalesService.getRetencionAlertas(90);
  }
}
