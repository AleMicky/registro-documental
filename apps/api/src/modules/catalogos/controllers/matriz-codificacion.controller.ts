import {
  Body,
  Controller,
  Get,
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
  CreateMatrizCodificacionDto,
  UpdateMatrizCodificacionDto,
} from '../dto/matriz-codificacion.dto';
import type { CatMatrizCodificacion } from '../entities/cat-matriz-codificacion.entity';
import { MatrizCodificacionService } from '../services/matriz-codificacion.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/matriz-codificacion')
export class MatrizCodificacionController {
  constructor(private readonly service: MatrizCodificacionService) {}

  @Get()
  @ApiOperation({ summary: 'Listar Matriz Maestra de Codificación Documental' })
  list(@Query() query: ListCatalogoQueryDto): Promise<CatMatrizCodificacion[]> {
    return this.service.list(query.soloActivos ?? false);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Agregar regla a la Matriz Maestra de Codificación' })
  create(
    @Body() dto: CreateMatrizCodificacionDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatMatrizCodificacion> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar regla de la Matriz Maestra de Codificación' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMatrizCodificacionDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatMatrizCodificacion> {
    return this.service.update(id, dto, user);
  }
}
