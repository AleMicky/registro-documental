import { openAsBlob } from 'node:fs';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  StreamableFile,
  UploadedFile,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  buildStreamableFile,
  DownloadAttachmentQueryDto,
  Protected,
} from '../../common';
import { CurrentUser, type AuthenticatedUser } from '../../modules/auth';
import { AlfrescoService } from './alfresco.service';
import { AlfrescoThumbnailService } from './alfresco-thumbnail.service';
import { NodeAccessPolicyRegistry } from './node-access-policy.registry';
import { UpdateContentQueryDto, UploadDocumentDto } from './dto/alfresco.dto';
import type {
  AlfrescoNode,
  AlfrescoVersionList,
  UploadedFilePayload,
} from './types/alfresco.types';
import { ArchivoSubido } from '../../common/uploads/archivo-subido';

@ApiTags('Alfresco')
@Protected()
@Controller('alfresco')
export class AlfrescoDocumentsController {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    private readonly nodeAccess: NodeAccessPolicyRegistry,
    private readonly thumbnails: AlfrescoThumbnailService,
  ) {}

  @Post('documents')
  @ArchivoSubido()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        parentId: { type: 'string' },
        name: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        autoRename: { type: 'boolean' },
        majorVersion: { type: 'boolean' },
        comment: { type: 'string' },
      },
    },
  })
  @ApiOperation({ summary: 'Subir un documento a Alfresco' })
  async uploadDocument(
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Body() dto: UploadDocumentDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }

    await this.alfrescoService.assertUserNodePermission(
      dto.parentId ?? 'root',
      user,
      'create',
    );

    await this.nodeAccess.assertFileAllowed(file.originalname, dto.name);

    return this.alfrescoService.uploadDocument({
      content: await openAsBlob(file.path, { type: file.mimetype }),
      originalName: file.originalname,
      mimeType: file.mimetype,
      parentId: dto.parentId,
      name: dto.name,
      title: dto.title,
      description: dto.description,
      autoRename: dto.autoRename,
      majorVersion: dto.majorVersion,
      comment: dto.comment,
    });
  }

  @Get('documents/:nodeId/content')
  @ApiParam({ name: 'nodeId', description: 'ID del documento en Alfresco' })
  @ApiOperation({
    summary: 'Descargar o visualizar el contenido de un documento',
  })
  async downloadContent(
    @Param('nodeId') nodeId: string,
    @Query() query: DownloadAttachmentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'read');
    const attachment = query.attachment ?? true;
    await this.nodeAccess.assert(
      nodeId,
      user,
      attachment ? 'download' : 'preview',
    );
    const downloaded = await this.alfrescoService.downloadContent(
      nodeId,
      attachment,
    );

    return buildStreamableFile({ ...downloaded, attachment });
  }

  @Get('documents/:nodeId/thumbnail')
  @ApiParam({ name: 'nodeId', description: 'ID del documento en Alfresco' })
  @ApiOperation({ summary: 'Miniatura de un documento (PDF, imagen u Office)' })
  async thumbnail(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'read');
    await this.nodeAccess.assert(nodeId, user, 'thumbnail');
    const downloaded = await this.thumbnails.download(
      nodeId,
      await this.nodeAccess.allowsLargeThumbnail(nodeId),
    );

    return buildStreamableFile({ ...downloaded, attachment: false });
  }

  @Put('documents/:nodeId/content')
  @ArchivoSubido()
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'nodeId', description: 'ID del documento en Alfresco' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({
    summary: 'Actualizar el contenido binario (nueva versión) de un documento',
  })
  async updateContent(
    @Param('nodeId') nodeId: string,
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Query() query: UpdateContentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }

    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'edit');
    await this.nodeAccess.assert(nodeId, user, 'edit');

    await this.nodeAccess.assertFileAllowed(file.originalname, query.name);

    const content = await openAsBlob(file.path, { type: file.mimetype });
    return this.alfrescoService.updateContent(nodeId, content, {
      mimeType: file.mimetype,
      majorVersion: query.majorVersion,
      comment: query.comment,
      name: query.name,
    });
  }

  @Get('documents/:nodeId/versions')
  @ApiParam({ name: 'nodeId', description: 'ID del documento en Alfresco' })
  @ApiOperation({ summary: 'Listar historial de versiones de un documento' })
  async listVersions(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoVersionList> {
    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'read');
    await this.nodeAccess.assert(nodeId, user, 'history');
    return this.alfrescoService.listVersions(nodeId);
  }
}
