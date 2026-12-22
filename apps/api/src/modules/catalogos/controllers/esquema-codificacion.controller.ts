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
  Put,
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
  CreateEsquemaCodificacionDto,
  UpdateEsquemaCodificacionDto,
} from '../dto/esquema-codificacion.dto';
import type { CatEsquemaCodificacion } from '../entities/cat-esquema-codificacion.entity';
import { EsquemaCodificacionService } from '../services/esquema-codificacion.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/esquema-codificacion')
export class EsquemaCodificacionController {
  constructor(private readonly service: EsquemaCodificacionService) {}

  @Get('activo')
  @ApiOperation({
    summary: 'Obtener el esquema de codificación documental predeterminado',
  })
  getActivo(): Promise<CatEsquemaCodificacion | null> {
    return this.service.getActivo();
  }

  @Get()
  @ApiOperation({
    summary:
      'Listar esquemas de codificación configurados (opcionalmente filtrados por sitio + globales)',
  })
  list(@Query('siteId') siteId?: string): Promise<CatEsquemaCodificacion[]> {
    return this.service.list(siteId);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear un nuevo esquema de codificación' })
  create(
    @Body() dto: CreateEsquemaCodificacionDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEsquemaCodificacion> {
    return this.service.create(dto, user);
  }

  @Put(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Actualizar estructura de segmentos, separador y clave de correlativo del esquema',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEsquemaCodificacionDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEsquemaCodificacion> {
    return this.service.update(id, dto, user);
  }

  @Patch(':id/predeterminado')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Marcar un esquema como predeterminado global' })
  setPredeterminado(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEsquemaCodificacion> {
    return this.service.setPredeterminado(id, user);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un esquema de codificación no predeterminado' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.remove(id, user);
  }
}
