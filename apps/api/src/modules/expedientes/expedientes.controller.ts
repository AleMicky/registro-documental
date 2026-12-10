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
} from '../auth';
import {
  CreateExpedienteDto,
  DeleteExpedienteQueryDto,
  ListExpedientesQueryDto,
  UpdateExpedienteDto,
} from './dto/expediente.dto';
import type { Expediente } from './entities/expediente.entity';
import {
  ExpedientesService,
  type PaginatedExpedientesResponse,
} from './expedientes.service';

@ApiTags('Expedientes')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('expedientes')
export class ExpedientesController {
  constructor(private readonly expedientesService: ExpedientesService) {}

  @Post()
  @ApiOperation({
    summary: 'Crear un expediente y su carpeta asociada en Alfresco',
  })
  create(
    @Body() dto: CreateExpedienteDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Expediente> {
    return this.expedientesService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Listar expedientes con paginación y filtros' })
  findAll(
    @Query() query: ListExpedientesQueryDto,
  ): Promise<PaginatedExpedientesResponse> {
    return this.expedientesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de un expediente y sus documentos' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Expediente> {
    return this.expedientesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar datos de un expediente y sincronizar con Alfresco',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateExpedienteDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Expediente> {
    return this.expedientesService.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Eliminar un expediente y su carpeta asociada en Alfresco',
  })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: DeleteExpedienteQueryDto,
  ): Promise<void> {
    return this.expedientesService.remove(id, query.permanent ?? false);
  }
}
