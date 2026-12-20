import {
  BadRequestException,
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
  Put,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  buildStreamableFile,
  DeletePermanentQueryDto,
  DownloadAttachmentQueryDto,
  type PaginatedResponse,
  Protected,
} from '../../common';
import type {
  AlfrescoVersionList,
  UploadedFilePayload,
} from '../../integrations/alfresco';
import { CurrentUser, type AuthenticatedUser } from '../auth';
import {
  DocumentosService,
  type FolderDocumentsResponse,
} from './documentos.service';
import {
  CreateDocumentoDto,
  ListDocumentosQueryDto,
  ListFolderDocumentosQueryDto,
  UpdateDocumentoDto,
  UploadNewVersionDto,
} from './dto/documento.dto';
import type { Documento } from './entities/documento.entity';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosController {
  constructor(private readonly documentosService: DocumentosService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'titulo'],
      properties: {
        file: { type: 'string', format: 'binary' },
        titulo: { type: 'string' },
        expedienteId: { type: 'string', format: 'uuid' },
        codigo: { type: 'string' },
        descripcion: { type: 'string' },
        tipoDocumental: { type: 'string' },
        area: { type: 'string' },
        confidencialidad: { type: 'string' },
        nombreArchivo: { type: 'string' },
        parentFolderId: { type: 'string' },
        relativePath: { type: 'string' },
        comment: { type: 'string' },
      },
    },
  })
  @ApiOperation({
    summary:
      'Registrar un documento en PostgreSQL y almacenar el archivo en Alfresco',
  })
  create(
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Body() dto: CreateDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }

    return this.documentosService.create(file, dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Listar documentos con paginación y filtros' })
  findAll(
    @Query() query: ListDocumentosQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResponse<Documento>> {
    return this.documentosService.findAll(query, user);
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
    return this.documentosService.listByFolder(folderId, query.siteId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de un documento registrado' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    return this.documentosService.findOne(id, user);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Descargar o visualizar el archivo desde Alfresco' })
  async download(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: DownloadAttachmentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    const attachment = query.attachment ?? true;
    const downloaded = await this.documentosService.download(
      id,
      attachment,
      user,
    );
    return buildStreamableFile({ ...downloaded, attachment });
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar metadatos de un documento y sincronizar con Alfresco',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    return this.documentosService.update(id, dto, user);
  }

  @Put(':id/version')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        majorVersion: { type: 'boolean' },
        comment: { type: 'string' },
        nombreArchivo: { type: 'string' },
      },
    },
  })
  @ApiOperation({
    summary:
      'Subir una nueva versión del archivo en Alfresco y actualizar metadatos',
  })
  uploadNewVersion(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Body() dto: UploadNewVersionDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }

    return this.documentosService.uploadNewVersion(id, file, dto, user);
  }

  @Get(':id/versions')
  @ApiOperation({
    summary: 'Listar historial de versiones del documento en Alfresco',
  })
  listVersions(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoVersionList> {
    return this.documentosService.listVersions(id, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un documento de PostgreSQL y Alfresco' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: DeletePermanentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.documentosService.remove(id, query.permanent ?? false, user);
  }
}
