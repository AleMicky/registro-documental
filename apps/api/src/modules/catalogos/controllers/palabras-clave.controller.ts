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
  CreatePalabraClaveDto,
  UpdatePalabraClaveDto,
} from '../dto/palabras-clave.dto';
import type { CatPalabraClave } from '../entities/cat-palabra-clave.entity';
import { PalabrasClaveService } from '../services/palabras-clave.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/palabras-clave')
export class PalabrasClaveController {
  constructor(private readonly service: PalabrasClaveService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar catálogo controlado de palabras clave y sinónimos',
  })
  list(@Query() query: ListCatalogoQueryDto): Promise<CatPalabraClave[]> {
    return this.service.list(query.soloActivos ?? false, query.siteId);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear palabra clave en el catálogo' })
  create(
    @Body() dto: CreatePalabraClaveDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatPalabraClave> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar palabra clave y sus sinónimos' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePalabraClaveDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatPalabraClave> {
    return this.service.update(id, dto, user);
  }

  @Post(':id/aprobar')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Aprobar una palabra clave propuesta' })
  aprobar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatPalabraClave> {
    return this.service.aprobar(id, user);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar palabra clave del catálogo' })
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.delete(id, user);
  }
}
