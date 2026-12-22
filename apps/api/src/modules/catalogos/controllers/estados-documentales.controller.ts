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
  CreateEstadoDocumentalDto,
  UpdateEstadoDocumentalDto,
} from '../dto/estados-documentales.dto';
import type { CatEstadoDocumental } from '../entities/cat-estado-documental.entity';
import { EstadosDocumentalesService } from '../services/estados-documentales.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/estados-documentales')
export class EstadosDocumentalesController {
  constructor(private readonly service: EstadosDocumentalesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar catálogo parametrizable de estados documentales' })
  list(@Query() query: ListCatalogoQueryDto): Promise<CatEstadoDocumental[]> {
    return this.service.list(query.soloActivos ?? false);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear estado documental parametrizable' })
  create(
    @Body() dto: CreateEstadoDocumentalDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEstadoDocumental> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar estado documental parametrizable' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEstadoDocumentalDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatEstadoDocumental> {
    return this.service.update(id, dto, user);
  }
}
