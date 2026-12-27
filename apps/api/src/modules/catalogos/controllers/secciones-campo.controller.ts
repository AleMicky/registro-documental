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
  CreateSeccionCampoDto,
  ListSeccionesCampoQueryDto,
  UpdateSeccionCampoDto,
} from '../dto/secciones-campo.dto';
import type { CatSeccionCampo } from '../entities/cat-seccion-campo.entity';
import { SeccionesCampoService } from '../services/secciones-campo.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/secciones-campo')
export class SeccionesCampoController {
  constructor(private readonly service: SeccionesCampoService) {}

  @Get()
  @ApiOperation({ summary: 'Listar las secciones de campos de un sitio' })
  list(
    @Query() query: ListSeccionesCampoQueryDto,
  ): Promise<CatSeccionCampo[]> {
    return this.service.list(query.siteId);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear una sección en un sitio' })
  create(
    @Body() dto: CreateSeccionCampoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatSeccionCampo> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Renombrar una sección' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSeccionCampoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatSeccionCampo> {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una sección (los campos se conservan)' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.remove(id, user);
  }
}
