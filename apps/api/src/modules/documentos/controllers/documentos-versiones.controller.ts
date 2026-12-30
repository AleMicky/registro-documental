import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  StreamableFile,
  UploadedFile,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  buildStreamableFile,
  DownloadAttachmentQueryDto,
  Protected,
} from '../../../common';
import type {
  AlfrescoVersionList,
  UploadedFilePayload,
} from '../../../integrations/alfresco';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { FormatosArchivoService } from '../../catalogos/services/formatos-archivo.service';
import { UploadNewVersionDto } from '../dto/version-documento.dto';
import type { Documento } from '../entities/documento.entity';
import { DocumentosVersionesService } from '../services/documentos-versiones.service';
import { ArchivoSubido } from '../../../common/uploads/archivo-subido';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosVersionesController {
  constructor(
    private readonly versionesService: DocumentosVersionesService,
    private readonly formatosService: FormatosArchivoService,
  ) {}

  @Get(':id/download')
  @ApiOperation({ summary: 'Descargar o visualizar el archivo desde Alfresco' })
  async download(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: DownloadAttachmentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    const attachment = query.attachment ?? true;
    const downloaded = await this.versionesService.download(
      id,
      attachment,
      user,
    );
    return buildStreamableFile({ ...downloaded, attachment });
  }

  @Put(':id/version')
  @ArchivoSubido()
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
  async uploadNewVersion(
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

    await this.formatosService.validarArchivo(file.originalname);
    if (dto.nombreArchivo?.trim()) {
      await this.formatosService.validarArchivo(dto.nombreArchivo);
    }
    return this.versionesService.uploadNewVersion(id, file, dto, user);
  }

  @Get(':id/versions')
  @ApiOperation({
    summary: 'Listar historial de versiones del documento en Alfresco',
  })
  listVersions(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoVersionList> {
    return this.versionesService.listVersions(id, user);
  }

  @Get(':id/versions/:versionId/download')
  @ApiOperation({
    summary:
      'Descargar o visualizar una versión histórica específica desde Alfresco',
  })
  async downloadVersion(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('versionId') versionId: string,
    @Query() query: DownloadAttachmentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    const attachment = query.attachment ?? true;
    const downloaded = await this.versionesService.downloadVersion(
      id,
      versionId,
      attachment,
      user,
    );
    return buildStreamableFile({ ...downloaded, attachment });
  }
}
