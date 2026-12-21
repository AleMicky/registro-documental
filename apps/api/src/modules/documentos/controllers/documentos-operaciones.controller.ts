import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import {
  CatalogarDocumentoDto,
  MoveDocumentoDto,
} from '../dto/catalogar-documento.dto';
import { ListFolderDocumentosQueryDto } from '../dto/list-documentos.dto';
import type { Documento } from '../entities/documento.entity';
import { DocumentosOperacionesService } from '../services/documentos-operaciones.service';
import type { FolderDocumentsResponse } from '../types/documentos.types';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosOperacionesController {
  constructor(
    private readonly operacionesService: DocumentosOperacionesService,
  ) {}

  @Post('catalogar')
  @ApiOperation({
    summary:
      'Crear ficha documental en PostgreSQL para un archivo ya existente en Alfresco',
  })
  catalogar(
    @Body() dto: CatalogarDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    return this.operacionesService.catalogar(dto, user);
  }

  @Get('by-folder/:folderId')
  @ApiOperation({
    summary:
      'Listar archivos en una carpeta de Alfresco combinados con su ficha en PostgreSQL',
  })
  listByFolder(
    @Param('folderId') folderId: string,
    @Query() query: ListFolderDocumentosQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FolderDocumentsResponse> {
    return this.operacionesService.listByFolder(folderId, query.siteId, user);
  }

  @Post(':id/mover')
  @ApiOperation({
    summary:
      'Mover un documento a otro expediente o carpeta en Alfresco y actualizar su ficha',
  })
  mover(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    return this.operacionesService.mover(id, dto, user);
  }
}
