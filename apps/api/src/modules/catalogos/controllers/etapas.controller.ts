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
import { CreateEtapaDto, UpdateEtapaDto } from '../dto/etapas.dto';
import type { CatEtapa } from '../entities/cat-etapa.entity';
import { EtapasService } from '../services/etapas.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/etapas')
export class EtapasController {
  constructor(private readonly service: EtapasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar catálogo de etapas del proyecto (ET01–ET14)' })
  list(@Query() query: ListCatalogoQueryDto): Promise<CatEtapa[]> {
    return this.service.list(query.soloActivos ?? false, query.siteId);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear etapa del proyecto' })
  create(
    @Body() dto: CreateEtapaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEtapa> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar etapa del proyecto' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEtapaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEtapa> {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar etapa del proyecto' })
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.delete(id, user);
  }
}
