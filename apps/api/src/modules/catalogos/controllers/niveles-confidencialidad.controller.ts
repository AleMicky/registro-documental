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
  CreateNivelConfidencialidadDto,
  UpdateNivelConfidencialidadDto,
} from '../dto/niveles-confidencialidad.dto';
import type { CatNivelConfidencialidad } from '../entities/cat-nivel-confidencialidad.entity';
import { NivelesConfidencialidadService } from '../services/niveles-confidencialidad.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/niveles-confidencialidad')
export class NivelesConfidencialidadController {
  constructor(private readonly service: NivelesConfidencialidadService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar catálogo parametrizable de niveles de confidencialidad',
  })
  list(
    @Query() query: ListCatalogoQueryDto,
  ): Promise<CatNivelConfidencialidad[]> {
    return this.service.list(query.soloActivos ?? false);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear nivel de confidencialidad' })
  create(
    @Body() dto: CreateNivelConfidencialidadDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatNivelConfidencialidad> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar nivel de confidencialidad' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateNivelConfidencialidadDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatNivelConfidencialidad> {
    return this.service.update(id, dto, user);
  }
}
