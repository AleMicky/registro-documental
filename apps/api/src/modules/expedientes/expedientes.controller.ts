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
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  DeletePermanentQueryDto,
  type PaginatedResponse,
  Protected,
} from '../../common';
import { CurrentUser, type AuthenticatedUser } from '../auth';
import {
  CreateExpedienteDto,
  ListExpedientesQueryDto,
  RelacionarProyectoDto,
  UpdateExpedienteDto,
} from './dto/expediente.dto';
import type { Expediente } from './entities/expediente.entity';
import type { ProyectoHistorialNombre } from './entities/proyecto-historial-nombre.entity';
import type { ProyectoRelacionado } from './entities/proyecto-relacionado.entity';
import { ExpedientesService } from './expedientes.service';

@ApiTags('Expedientes')
@Protected()
@Controller('expedientes')
export class ExpedientesController {
  constructor(private readonly expedientesService: ExpedientesService) {}

  @Get('siguiente-codigo')
  @ApiOperation({
    summary: 'Previsualizar el siguiente código correlativo de proyecto (PRY-PPP)',
  })
  previewNextCodigo(): Promise<{ codigoSugerido: string }> {
    return this.expedientesService.previewNextCodigo();
  }

  @Post()
  @ApiOperation({
    summary:
      'Crear un proyecto/expediente (con código PRY-PPP automático opcional) y su carpeta en Alfresco',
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
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResponse<Expediente>> {
    return this.expedientesService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de un expediente y sus documentos' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Expediente> {
    return this.expedientesService.findOne(id, user);
  }

  @Get(':id/historial-nombres')
  @ApiOperation({
    summary: 'Consultar historial de cambios de denominación oficial del proyecto',
  })
  getHistorialNombres(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProyectoHistorialNombre[]> {
    return this.expedientesService.getHistorialNombres(id);
  }

  @Get(':id/relacionados')
  @ApiOperation({ summary: 'Listar proyectos relacionados al proyecto' })
  listRelacionados(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProyectoRelacionado[]> {
    return this.expedientesService.listRelacionados(id);
  }

  @Post(':id/relacionados')
  @ApiOperation({ summary: 'Vincular un proyecto relacionado' })
  addRelacionado(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RelacionarProyectoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProyectoRelacionado> {
    return this.expedientesService.addRelacionado(id, dto, user);
  }

  @Delete(':id/relacionados/:relacionadoId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desvincular un proyecto relacionado' })
  removeRelacionado(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('relacionadoId', ParseUUIDPipe) relacionadoId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.expedientesService.removeRelacionado(id, relacionadoId, user);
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
    @Query() query: DeletePermanentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.expedientesService.remove(id, query.permanent ?? false, user);
  }
}
