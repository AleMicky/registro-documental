import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  buildStreamableFile,
  DeletePermanentQueryDto,
  DownloadAttachmentQueryDto,
  Protected,
} from '../../common';
import { CurrentUser, type AuthenticatedUser } from '../../modules/auth';
import { AlfrescoService } from './alfresco.service';
import {
  CheckFolderPermissionsQueryDto,
  CreateFolderDto,
  ListChildrenQueryDto,
  SearchNodesQueryDto,
  UpdateContentQueryDto,
  UpdateNodeDto,
  UploadDocumentDto,
} from './dto/alfresco.dto';
import type {
  AlfrescoFolderPermissions,
  AlfrescoHealthStatus,
  AlfrescoNode,
  AlfrescoNodeList,
  AlfrescoUserSite,
  AlfrescoVersionList,
  UploadedFilePayload,
} from './types/alfresco.types';

@ApiTags('Alfresco')
@Protected()
@Controller('alfresco')
export class AlfrescoController {
  constructor(private readonly alfrescoService: AlfrescoService) {}

  @Get('health')
  @ApiOperation({ summary: 'Verificar conectividad con el repositorio Alfresco' })
  checkHealth(): Promise<AlfrescoHealthStatus> {
    return this.alfrescoService.checkHealth();
  }

  @Get('my-spaces')
  @ApiOperation({
    summary:
      'Sincronizar la cuenta actual en Alfresco (si no existe) y listar los sitios a los que tiene acceso con su rol',
  })
  listMySpaces(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoUserSite[]> {
    return this.alfrescoService.listUserSites({
      username: user.username,
      email: user.email,
      name: user.name,
    });
  }

  @Get('folders/:folderId/permissions')
  @ApiParam({
    name: 'folderId',
    description: 'ID de la carpeta en Alfresco',
  })
  @ApiOperation({
    summary:
      'Verificar en Alfresco si la cuenta actual puede cargar documentos en la carpeta',
  })
  checkFolderPermissions(
    @Param('folderId') folderId: string,
    @Query() query: CheckFolderPermissionsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoFolderPermissions> {
    return this.alfrescoService.checkUserFolderPermissions(
      folderId,
      user.username,
      query.siteId,
    );
  }

  @Get('search')
  @ApiOperation({ summary: 'Buscar nodos en Alfresco mediante AFTS' })
  searchNodes(@Query() query: SearchNodesQueryDto): Promise<AlfrescoNodeList> {
    return this.alfrescoService.searchNodes({
      query: query.query,
      skipCount: query.skipCount,
      maxItems: query.maxItems,
    });
  }

  @Get('nodes/:nodeId')
  @ApiParam({
    name: 'nodeId',
    description: 'ID del nodo en Alfresco o "root" para el nodo raíz configurado',
  })
  @ApiOperation({ summary: 'Obtener metadatos de un nodo en Alfresco' })
  getNode(@Param('nodeId') nodeId: string): Promise<AlfrescoNode> {
    return this.alfrescoService.getNode(nodeId);
  }

  @Get('nodes/:nodeId/children')
  @ApiParam({
    name: 'nodeId',
    description: 'ID de la carpeta padre o "root" para la raíz configurada',
  })
  @ApiOperation({ summary: 'Listar hijos (carpetas y documentos) de un nodo' })
  listChildren(
    @Param('nodeId') nodeId: string,
    @Query() query: ListChildrenQueryDto,
  ): Promise<AlfrescoNodeList> {
    return this.alfrescoService.listChildren(nodeId, {
      skipCount: query.skipCount,
      maxItems: query.maxItems,
      relativePath: query.relativePath,
      where: query.where,
    });
  }

  @Post('folders')
  @ApiOperation({ summary: 'Crear una carpeta en Alfresco' })
  createFolder(@Body() dto: CreateFolderDto): Promise<AlfrescoNode> {
    return this.alfrescoService.createFolder(dto);
  }

  @Post('documents')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        parentId: { type: 'string' },
        name: { type: 'string' },
        relativePath: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        autoRename: { type: 'boolean' },
        overwrite: { type: 'boolean' },
        majorVersion: { type: 'boolean' },
        comment: { type: 'string' },
      },
    },
  })
  @ApiOperation({ summary: 'Subir un documento a Alfresco' })
  uploadDocument(
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Body() dto: UploadDocumentDto,
  ): Promise<AlfrescoNode> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }

    return this.alfrescoService.uploadDocument({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      parentId: dto.parentId,
      name: dto.name,
      relativePath: dto.relativePath,
      title: dto.title,
      description: dto.description,
      autoRename: dto.autoRename,
      overwrite: dto.overwrite,
      majorVersion: dto.majorVersion,
      comment: dto.comment,
    });
  }

  @Get('documents/:nodeId/content')
  @ApiParam({ name: 'nodeId', description: 'ID del documento en Alfresco' })
  @ApiOperation({ summary: 'Descargar o visualizar el contenido de un documento' })
  async downloadContent(
    @Param('nodeId') nodeId: string,
    @Query() query: DownloadAttachmentQueryDto,
  ): Promise<StreamableFile> {
    const attachment = query.attachment ?? true;
    const downloaded = await this.alfrescoService.downloadContent(
      nodeId,
      attachment,
    );

    return buildStreamableFile({ ...downloaded, attachment });
  }

  @Put('documents/:nodeId/content')
  @UseInterceptors(FileInterceptor('file'))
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
  updateContent(
    @Param('nodeId') nodeId: string,
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Query() query: UpdateContentQueryDto,
  ): Promise<AlfrescoNode> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }

    return this.alfrescoService.updateContent(nodeId, file.buffer, {
      mimeType: file.mimetype,
      majorVersion: query.majorVersion,
      comment: query.comment,
      name: query.name,
    });
  }

  @Get('documents/:nodeId/versions')
  @ApiParam({ name: 'nodeId', description: 'ID del documento en Alfresco' })
  @ApiOperation({ summary: 'Listar historial de versiones de un documento' })
  listVersions(@Param('nodeId') nodeId: string): Promise<AlfrescoVersionList> {
    return this.alfrescoService.listVersions(nodeId);
  }

  @Patch('nodes/:nodeId')
  @ApiParam({ name: 'nodeId', description: 'ID del nodo en Alfresco' })
  @ApiOperation({ summary: 'Actualizar nombre o metadatos de un nodo' })
  updateNode(
    @Param('nodeId') nodeId: string,
    @Body() dto: UpdateNodeDto,
  ): Promise<AlfrescoNode> {
    return this.alfrescoService.updateNode(nodeId, dto);
  }

  @Delete('nodes/:nodeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'nodeId', description: 'ID del nodo en Alfresco' })
  @ApiOperation({
    summary: 'Eliminar un nodo en Alfresco (papelera o permanente)',
  })
  deleteNode(
    @Param('nodeId') nodeId: string,
    @Query() query: DeletePermanentQueryDto,
  ): Promise<void> {
    return this.alfrescoService.deleteNode(nodeId, query.permanent ?? false);
  }
}
