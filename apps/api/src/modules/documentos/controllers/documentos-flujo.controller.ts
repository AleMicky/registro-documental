import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { EjecutarTransicionFlujoDto } from '../dto/flujo-documento.dto';
import type { CatFlujoTransicion } from '../entities/cat-flujo-transicion.entity';
import type { DocumentoFlujoEvento } from '../entities/documento-flujo-evento.entity';
import type { DocumentoRevision } from '../entities/documento-revision.entity';
import type { Documento } from '../entities/documento.entity';
import { DocumentosFlujoService } from '../services/documentos-flujo.service';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosFlujoController {
  constructor(private readonly flujoService: DocumentosFlujoService) {}

  @Get(':id/flujo/transiciones')
  @ApiOperation({
    summary:
      'Listar transiciones de flujo disponibles desde el estado actual (parametrizadas en BD)',
  })
  listTransiciones(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatFlujoTransicion[]> {
    return this.flujoService.listTransicionesDisponibles(id, user);
  }

  @Post(':id/flujo/transicionar')
  @ApiOperation({
    summary:
      'Ejecutar una transición de estado del flujo documental con auditoría y sincronización Alfresco',
  })
  ejecutarTransicion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EjecutarTransicionFlujoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    return this.flujoService.ejecutarTransicion(id, dto, user);
  }

  @Get(':id/flujo/historial')
  @ApiOperation({
    summary: 'Consultar historial de eventos y observaciones del flujo',
  })
  listHistorial(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DocumentoFlujoEvento[]> {
    return this.flujoService.listHistorial(id, user);
  }

  @Get(':id/revisiones')
  @ApiOperation({
    summary: 'Listar historial inmutable de revisiones (RV00, RV01...)',
  })
  listRevisiones(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DocumentoRevision[]> {
    return this.flujoService.listRevisiones(id, user);
  }
}
