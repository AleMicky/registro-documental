import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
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
import {
  CreateCampoAtributoDto,
  ListCampoOpcionesQueryDto,
  SaveCampoOpcionDto,
} from '../dto/campo-opciones.dto';
import { CampoAtributosService } from '../services/campo-atributos.service';
import { CampoOpcionesService } from '../services/campo-opciones.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/campo-opciones')
export class CampoOpcionesController {
  constructor(
    private readonly opciones: CampoOpcionesService,
    private readonly atributos: CampoAtributosService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Opciones, atributos y condiciones de los campos' })
  list(@Query() query: ListCampoOpcionesQueryDto) {
    return this.opciones.list(query.siteId, query.todos);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  create(
    @Body() dto: SaveCampoOpcionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.opciones.create(dto, user);
  }

  @Put(':id')
  @UseGuards(SeguridadAdminGuard)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveCampoOpcionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.opciones.update(id, dto, user);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.opciones.remove(id, user);
  }

  @Post('atributos')
  @UseGuards(SeguridadAdminGuard)
  createAtributo(
    @Body() dto: CreateCampoAtributoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.atributos.create(dto, user);
  }

  @Delete('atributos/:id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  removeAtributo(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.atributos.remove(id, user);
  }
}
