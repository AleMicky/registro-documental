import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { DeletePermanentQueryDto, Protected } from '../../common';
import { CurrentUser, type AuthenticatedUser } from '../../modules/auth';
import { AlfrescoService } from './alfresco.service';
import {
  NodeAccessPolicyRegistry,
  type NodoConAutor,
} from './node-access-policy.registry';
import {
  CheckFolderPermissionsQueryDto,
  CreateFolderDto,
  ListChildrenQueryDto,
  SearchNodesQueryDto,
  UpdateNodeDto,
} from './dto/alfresco.dto';
import type {
  AlfrescoFolderPermissions,
  AlfrescoHealthStatus,
  AlfrescoNode,
  AlfrescoNodeList,
  AlfrescoUserSite,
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
  @ApiOperation({
    summary: 'Verificar conectividad con el repositorio Alfresco',
  })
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
  async checkFolderPermissions(
    @Param('folderId') folderId: string,
    @Query() query: CheckFolderPermissionsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoFolderPermissions> {
    const permisos = await this.alfrescoService.checkUserFolderPermissions(
      folderId,
      user.username,
      query.siteId,
      user.roles,
    );
    const [carpeta] = await this.nodeAccess.withRealAuthor([
      {
        id: permisos.folderId,
        modifiedAt: permisos.folderModifiedAt ?? undefined,
        modifiedByUser: undefined,
      } as NodoConAutor,
    ]);
    return {
      ...permisos,
      folderModifiedBy:
        carpeta.modifiedByUser?.displayName ?? permisos.folderModifiedBy,
    };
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

    const result = await this.alfrescoService.searchNodes({
      query: query.query,
      filterQueries: scope ? [scope] : undefined,
      skipCount: query.skipCount,
      maxItems: query.maxItems,
    });
    return {
      ...result,
      items: await this.nodeAccess.filterVisible(result.items, user),
    };
  }

  @Get('nodes/:nodeId')
  @ApiParam({
    name: 'nodeId',
    description:
      'ID del nodo en Alfresco o "root" para el nodo raíz configurado',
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
    const result = await this.alfrescoService.listChildren(nodeId, {
      skipCount: query.skipCount,
      maxItems: query.maxItems,
      where: query.where,
    });
    return {
      ...result,
      items: await this.nodeAccess.withRealAuthor(
        await this.nodeAccess.filterVisible(result.items, user),
      ),
    };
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
    await this.assertRenombrado(nodeId, dto);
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

  /** El nombre también puede llegar como propiedad (`cm:name`). */
  private async assertRenombrado(
    nodeId: string,
    dto: UpdateNodeDto,
  ): Promise<void> {
    const nombres = [
      dto.name,
      ...Object.entries(dto.properties ?? {})
        .filter(([clave]) => /[:}]name$/i.test(clave))
        .map(([, valor]) => valor),
    ].filter((nombre) => nombre !== undefined && nombre !== null);
    if (nombres.length === 0) return;

    const nodo = await this.alfrescoService.getNode(nodeId);
    if (nodo.isFolder) return;
    for (const nombre of nombres) {
      await this.nodeAccess.assertRenameAllowed(nodo.name, String(nombre));
    }
  }
}
