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
  CreateMetadatoCampoDto,
  ListMetadatosCamposQueryDto,
  UpdateMetadatoCampoDto,
} from '../dto/metadatos.dto';
import type { CatMetadatoCampo } from '../entities/cat-metadato-campo.entity';
import { MetadatosService } from '../services/metadatos.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/metadatos')
export class MetadatosController {
  constructor(private readonly metadatosService: MetadatosService) {}

  @Get()
  @ApiOperation({
    summary:
      'Listar definiciones de metadatos dinámicos (globales o por tipo documental)',
  })
  listMetadatosCampos(
    @Query() query: ListMetadatosCamposQueryDto,
  ): Promise<CatMetadatoCampo[]> {
    return this.metadatosService.listMetadatosCampos(query);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Crear una nueva definición de campo de metadato' })
  createMetadatoCampo(
    @Body() dto: CreateMetadatoCampoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatMetadatoCampo> {
    return this.metadatosService.createMetadatoCampo(dto, user.username);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar una definición de campo de metadato' })
  updateMetadatoCampo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMetadatoCampoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatMetadatoCampo> {
    return this.metadatosService.updateMetadatoCampo(id, dto, user.username);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una definición de campo de metadato' })
  deleteMetadatoCampo(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.metadatosService.deleteMetadatoCampo(id, user.username);
  }
}
