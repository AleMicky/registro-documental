import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import { UpsertSitioConfigDto } from '../dto/sitio-config.dto';
import { SitioConfigService } from '../services/sitio-config.service';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { SitioFormatoCodigoService } from '../services/sitio-formato-codigo.service';
import type {
  SitioConfigDetalle,
  SitioConfigItem,
  SitioCorrelativoItem,
} from '../types/sitio-config.types';

@ApiTags('Repositorio (Configuración por Sitio)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/sitios/:siteId')
export class SitioConfigController {
  constructor(
    private readonly sitioConfigService: SitioConfigService,
    private readonly formatoCodigoService: SitioFormatoCodigoService,
  ) {}

  @Get('config')
  @ApiParam({ name: 'siteId', description: 'Identificador corto del sitio' })
  @ApiOperation({
    summary:
      'Obtener la configuración del sitio y sus parámetros resueltos con herencia global',
  })
  getConfig(@Param('siteId') siteId: string): Promise<SitioConfigDetalle> {
    return this.sitioConfigService.getConfig(siteId);
  }

  @Put('config')
  @ApiParam({ name: 'siteId', description: 'Identificador corto del sitio' })
  @ApiOperation({
    summary:
      'Crear o actualizar parámetros, codificación/correlativos y notificaciones del sitio',
  })
  upsertConfig(
    @Param('siteId') siteId: string,
    @Body() dto: UpsertSitioConfigDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SitioConfigItem> {
    return this.sitioConfigService.upsertConfig(siteId, dto, user);
  }

  @Delete('config')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'siteId', description: 'Identificador corto del sitio' })
  @ApiOperation({
    summary:
      'Restablecer la configuración del sitio para heredar todos los valores globales',
  })
  resetConfig(
    @Param('siteId') siteId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.sitioConfigService.resetConfig(siteId, user);
  }

  @Post('formato-codigo')
  @ApiParam({ name: 'siteId', description: 'Identificador corto del sitio' })
  @ApiOperation({
    summary: 'Crear el formato de código propio del sitio y activarlo',
  })
  crearFormatoCodigo(
    @Param('siteId') siteId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEsquemaCodificacion> {
    return this.formatoCodigoService.crearPropio(siteId, user);
  }

  @Get('correlativos')
  @ApiParam({ name: 'siteId', description: 'Identificador corto del sitio' })
  @ApiOperation({
    summary: 'Listar los contadores correlativos dinámicos asociados al sitio',
  })
  listCorrelativos(
    @Param('siteId') siteId: string,
  ): Promise<SitioCorrelativoItem[]> {
    return this.sitioConfigService.listCorrelativos(siteId);
  }
}
