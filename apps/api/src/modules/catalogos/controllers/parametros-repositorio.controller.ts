import {
  Body,
  Controller,
  Get,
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
import { ListCatalogoQueryDto } from '../dto/common.dto';
import { UpsertParametroRepositorioDto } from '../dto/parametros-repositorio.dto';
import type { CatParametroRepositorio } from '../entities/cat-parametro-repositorio.entity';
import { ParametrosRepositorioService } from '../services/parametros-repositorio.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/parametros')
export class ParametrosRepositorioController {
  constructor(private readonly service: ParametrosRepositorioService) {}

  @Get()
  @ApiOperation({
    summary:
      'Listar parámetros dinámicos del repositorio (prefijos, dígitos, aspectos Alfresco)',
  })
  list(
    @Query() query: ListCatalogoQueryDto,
  ): Promise<CatParametroRepositorio[]> {
    return this.service.list(query.soloActivos ?? false);
  }

  @Put()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear o actualizar un parámetro del repositorio' })
  upsert(
    @Body() dto: UpsertParametroRepositorioDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatParametroRepositorio> {
    return this.service.upsert(dto, user);
  }
}
