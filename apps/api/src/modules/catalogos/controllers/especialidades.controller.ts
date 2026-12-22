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
  CreateEspecialidadDto,
  UpdateEspecialidadDto,
} from '../dto/especialidades.dto';
import type { CatEspecialidad } from '../entities/cat-especialidad.entity';
import { EspecialidadesService } from '../services/especialidades.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/especialidades')
export class EspecialidadesController {
  constructor(private readonly service: EspecialidadesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar catálogo de especialidades técnicas' })
  list(@Query() query: ListCatalogoQueryDto): Promise<CatEspecialidad[]> {
    return this.service.list(query.soloActivos ?? false, query.siteId);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear especialidad en el catálogo' })
  create(
    @Body() dto: CreateEspecialidadDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEspecialidad> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar especialidad del catálogo' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEspecialidadDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEspecialidad> {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar especialidad del catálogo' })
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.delete(id, user);
  }
}
