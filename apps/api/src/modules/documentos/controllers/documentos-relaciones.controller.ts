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
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { CrearRelacionDocumentoDto } from '../dto/relacion-documento.dto';
import type { CatTipoRelacionDocumento } from '../entities/cat-tipo-relacion-documento.entity';
import { DocumentosRelacionesService } from '../services/documentos-relaciones.service';
import type { DocumentoRelacionItem } from '../types/relaciones.types';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosRelacionesController {
  constructor(private readonly relaciones: DocumentosRelacionesService) {}

  @Get('relaciones/tipos')
  @ApiOperation({ summary: 'Catálogo de tipos de relación entre documentos' })
  listTipos(): Promise<CatTipoRelacionDocumento[]> {
    return this.relaciones.listTipos();
  }

  @Get(':id/relaciones')
  @ApiOperation({ summary: 'Documentos relacionados, en ambos sentidos' })
  list(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DocumentoRelacionItem[]> {
    return this.relaciones.list(id, user);
  }

  @Post(':id/relaciones')
  @ApiOperation({ summary: 'Relacionar el documento con otro' })
  create(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CrearRelacionDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DocumentoRelacionItem> {
    return this.relaciones.create(id, dto, user);
  }

  @Post(':id/relaciones/:relacionId/sincronizar')
  @ApiOperation({ summary: 'Reintentar la asociación en Alfresco' })
  sincronizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('relacionId', ParseUUIDPipe) relacionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ syncPendiente: boolean }> {
    return this.relaciones.sincronizar(id, relacionId, user);
  }

  @Delete(':id/relaciones/:relacionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar una relación' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('relacionId', ParseUUIDPipe) relacionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.relaciones.remove(id, relacionId, user);
  }
}
