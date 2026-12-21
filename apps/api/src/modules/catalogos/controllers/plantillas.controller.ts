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
  ApplyPlantillaDto,
  CreatePlantillaDto,
  UpdatePlantillaDto,
} from '../dto/plantillas.dto';
import type { CatPlantillaCarpeta } from '../entities/cat-plantilla-carpeta.entity';
import { PlantillasService } from '../services/plantillas.service';
import type { ApplyPlantillaResult } from '../types/plantillas.types';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/plantillas')
export class PlantillasController {
  constructor(private readonly plantillasService: PlantillasService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar plantillas de estructura de carpetas y ACL',
  })
  listPlantillas(
    @Query() query: ListCatalogoQueryDto,
  ): Promise<CatPlantillaCarpeta[]> {
    return this.plantillasService.listPlantillas(query.soloActivos ?? false);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear una nueva plantilla de carpetas y ACL' })
  createPlantilla(
    @Body() dto: CreatePlantillaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatPlantillaCarpeta> {
    return this.plantillasService.createPlantilla(dto, user.username);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar una plantilla de carpetas y ACL' })
  updatePlantilla(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlantillaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatPlantillaCarpeta> {
    return this.plantillasService.updatePlantilla(id, dto, user.username);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una plantilla de carpetas' })
  deletePlantilla(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.plantillasService.deletePlantilla(id, user.username);
  }

  @Post(':id/aplicar')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Aplicar recursivamente una plantilla de subcarpetas y permisos ACL sobre una carpeta de Alfresco',
  })
  applyPlantilla(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApplyPlantillaDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ApplyPlantillaResult> {
    return this.plantillasService.applyPlantilla(id, dto, user.username);
  }
}
