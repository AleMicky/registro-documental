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
import { NodeAccessPolicyRegistry } from './node-access-policy.registry';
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
  constructor(
    private readonly alfrescoService: AlfrescoService,
    private readonly nodeAccess: NodeAccessPolicyRegistry,
  ) {}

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
      user.roles,
    );
  }

  @Get('search')
  @ApiOperation({ summary: 'Buscar nodos en Alfresco mediante AFTS' })
  async searchNodes(
    @Query() query: SearchNodesQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNodeList> {
    let scope: string | undefined;

    if (!this.alfrescoService.isAppAdmin(user)) {
      const userSites = await this.alfrescoService.listUserSites(user.username);
      const docLibIds = userSites
        .map((site) => site.documentLibraryId)
        .filter((id): id is string => Boolean(id));

      if (docLibIds.length === 0) {
        return {
          items: [],
          pagination: {
            count: 0,
            hasMoreItems: false,
            totalItems: 0,
            skipCount: query.skipCount ?? 0,
            maxItems: query.maxItems ?? 25,
          },
        };
      }

      scope = docLibIds
        .map((id) => `ANCESTOR:'workspace://SpacesStore/${id}'`)
        .join(' OR ');
    }

    return this.alfrescoService.searchNodes({
      query: query.query,
      filterQueries: scope ? [scope] : undefined,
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
  async getNode(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'read');
    return this.alfrescoService.getNode(nodeId);
  }

  @Get('nodes/:nodeId/children')
  @ApiParam({
    name: 'nodeId',
    description: 'ID de la carpeta padre o "root" para la raíz configurada',
  })
  @ApiOperation({ summary: 'Listar hijos (carpetas y documentos) de un nodo' })
  async listChildren(
    @Param('nodeId') nodeId: string,
    @Query() query: ListChildrenQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNodeList> {
    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'read');
    return this.alfrescoService.listChildren(nodeId, {
      skipCount: query.skipCount,
      maxItems: query.maxItems,
      where: query.where,
    });
  }

  @Post('folders')
  @ApiOperation({ summary: 'Crear una carpeta en Alfresco' })
  async createFolder(
    @Body() dto: CreateFolderDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    await this.alfrescoService.assertUserNodePermission(
      dto.parentId ?? 'root',
      user,
      'create',
    );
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

    return this.alfrescoService.uploadDocument({
      buffer: file.buffer,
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
  @ApiOperation({ summary: 'Descargar o visualizar el contenido de un documento' })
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
  async listVersions(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoVersionList> {
    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'read');
    await this.nodeAccess.assert(nodeId, user, 'history');
    return this.alfrescoService.listVersions(nodeId);
  }

  @Patch('nodes/:nodeId')
  @ApiParam({ name: 'nodeId', description: 'ID del nodo en Alfresco' })
  @ApiOperation({ summary: 'Actualizar nombre o metadatos de un nodo' })
  async updateNode(
    @Param('nodeId') nodeId: string,
    @Body() dto: UpdateNodeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'edit');
    await this.nodeAccess.assert(nodeId, user, 'edit');
    return this.alfrescoService.updateNode(nodeId, dto);
  }

  @Delete('nodes/:nodeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'nodeId', description: 'ID del nodo en Alfresco' })
  @ApiOperation({
    summary: 'Eliminar un nodo en Alfresco (papelera o permanente)',
  })
  async deleteNode(
    @Param('nodeId') nodeId: string,
    @Query() query: DeletePermanentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.alfrescoService.assertUserNodePermission(nodeId, user, 'delete');
    await this.nodeAccess.assert(nodeId, user, 'delete');
    return this.alfrescoService.deleteNode(nodeId, query.permanent ?? false);
  }
}
