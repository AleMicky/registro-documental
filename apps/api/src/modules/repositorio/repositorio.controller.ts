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
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { DeletePermanentQueryDto } from '../../common';
import type {
  AlfrescoDeletedNodeList,
  AlfrescoNode,
  AlfrescoNodeList,
  AlfrescoNodePermissionsDetail,
  AlfrescoSite,
  AlfrescoSiteGroupMember,
  AlfrescoSiteList,
  AlfrescoSitePersonMember,
} from '../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../auth';
import { SeguridadAdminGuard } from '../seguridad';
import {
  AddSiteGroupMemberDto,
  AddSitePersonMemberDto,
  CreateRepoFolderDto,
  CreateSitioDto,
  ListPapeleraQueryDto,
  ListRepoChildrenQueryDto,
  ListSitiosQueryDto,
  UpdateNodePermissionsDto,
  UpdateRepoFolderDto,
  UpdateSiteMemberRoleDto,
  UpdateSitioDto,
} from './dto/repositorio.dto';
import { RepositorioService } from './repositorio.service';
import type {
  RepositorioAutoridadesResponse,
  RepositorioSistemaEstadoResponse,
  RepositorioSitioDetalle,
} from './types/repositorio.types';

@ApiTags('Repositorio (Administración Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio')
export class RepositorioController {
  constructor(private readonly repositorioService: RepositorioService) {}

  // ==================== SITIOS ====================

  @Get('sitios')
  @ApiOperation({ summary: 'Listar todos los sitios del repositorio Alfresco' })
  listSitios(@Query() query: ListSitiosQueryDto): Promise<AlfrescoSiteList> {
    return this.repositorioService.listSitios(query);
  }

  @Get('sitios/:siteId')
  @ApiParam({ name: 'siteId', description: 'Identificador corto del sitio' })
  @ApiOperation({
    summary: 'Obtener detalle de un sitio con sus grupos y usuarios miembros',
  })
  getSitioDetalle(
    @Param('siteId') siteId: string,
  ): Promise<RepositorioSitioDetalle> {
    return this.repositorioService.getSitioDetalle(siteId);
  }

  @Post('sitios')
  @ApiOperation({ summary: 'Crear un nuevo sitio en Alfresco' })
  createSitio(
    @Body() dto: CreateSitioDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoSite> {
    return this.repositorioService.createSitio(dto, user.username);
  }

  @Patch('sitios/:siteId')
  @ApiOperation({ summary: 'Actualizar título, descripción o visibilidad del sitio' })
  updateSitio(
    @Param('siteId') siteId: string,
    @Body() dto: UpdateSitioDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoSite> {
    return this.repositorioService.updateSitio(siteId, dto, user.username);
  }

  @Delete('sitios/:siteId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un sitio en Alfresco' })
  deleteSitio(
    @Param('siteId') siteId: string,
    @Query() query: DeletePermanentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.repositorioService.deleteSitio(
      siteId,
      query.permanent ?? false,
      user.username,
    );
  }

  // ==================== MIEMBROS DE SITIO ====================

  @Post('sitios/:siteId/grupos')
  @ApiOperation({ summary: 'Agregar un grupo a un sitio con un rol' })
  addSiteGroupMember(
    @Param('siteId') siteId: string,
    @Body() dto: AddSiteGroupMemberDto,
  ): Promise<AlfrescoSiteGroupMember> {
    return this.repositorioService.addSiteGroupMember(siteId, dto);
  }

  @Patch('sitios/:siteId/grupos/:groupId')
  @ApiOperation({ summary: 'Cambiar el rol de un grupo dentro de un sitio' })
  updateSiteGroupMemberRole(
    @Param('siteId') siteId: string,
    @Param('groupId') groupId: string,
    @Body() dto: UpdateSiteMemberRoleDto,
  ): Promise<AlfrescoSiteGroupMember> {
    return this.repositorioService.updateSiteGroupMemberRole(
      siteId,
      groupId,
      dto,
    );
  }

  @Delete('sitios/:siteId/grupos/:groupId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar un grupo de un sitio' })
  removeSiteGroupMember(
    @Param('siteId') siteId: string,
    @Param('groupId') groupId: string,
  ): Promise<void> {
    return this.repositorioService.removeSiteGroupMember(siteId, groupId);
  }

  @Post('sitios/:siteId/usuarios')
  @ApiOperation({ summary: 'Agregar un usuario a un sitio con un rol' })
  addSitePersonMember(
    @Param('siteId') siteId: string,
    @Body() dto: AddSitePersonMemberDto,
  ): Promise<AlfrescoSitePersonMember> {
    return this.repositorioService.addSitePersonMember(siteId, dto);
  }

  @Patch('sitios/:siteId/usuarios/:username')
  @ApiOperation({ summary: 'Cambiar el rol de un usuario dentro de un sitio' })
  updateSitePersonMemberRole(
    @Param('siteId') siteId: string,
    @Param('username') username: string,
    @Body() dto: UpdateSiteMemberRoleDto,
  ): Promise<AlfrescoSitePersonMember> {
    return this.repositorioService.updateSitePersonMemberRole(
      siteId,
      username,
      dto,
    );
  }

  @Delete('sitios/:siteId/usuarios/:username')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar un usuario de un sitio' })
  removeSitePersonMember(
    @Param('siteId') siteId: string,
    @Param('username') username: string,
  ): Promise<void> {
    return this.repositorioService.removeSitePersonMember(siteId, username);
  }

  // ==================== CARPETAS Y PERMISOS (ACL) ====================

  @Get('nodos/:nodeId/hijos')
  @ApiOperation({ summary: 'Listar carpetas o nodos hijos de un nodo en Alfresco' })
  listNodeChildren(
    @Param('nodeId') nodeId: string,
    @Query() query: ListRepoChildrenQueryDto,
  ): Promise<AlfrescoNodeList> {
    return this.repositorioService.listNodeChildren(nodeId, query);
  }

  @Post('carpetas')
  @ApiOperation({ summary: 'Crear una nueva carpeta en el repositorio' })
  createFolder(@Body() dto: CreateRepoFolderDto): Promise<AlfrescoNode> {
    return this.repositorioService.createFolder(dto);
  }

  @Patch('carpetas/:folderId')
  @ApiOperation({ summary: 'Renombrar o actualizar metadatos de una carpeta' })
  updateFolder(
    @Param('folderId') folderId: string,
    @Body() dto: UpdateRepoFolderDto,
  ): Promise<AlfrescoNode> {
    return this.repositorioService.updateFolder(folderId, dto);
  }

  @Delete('carpetas/:folderId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una carpeta (papelera o permanente)' })
  deleteFolder(
    @Param('folderId') folderId: string,
    @Query() query: DeletePermanentQueryDto,
  ): Promise<void> {
    return this.repositorioService.deleteFolder(
      folderId,
      query.permanent ?? false,
    );
  }

  @Get('nodos/:nodeId/permisos')
  @ApiOperation({
    summary: 'Obtener permisos heredados, locales y herencia de un nodo',
  })
  getNodePermissions(
    @Param('nodeId') nodeId: string,
  ): Promise<AlfrescoNodePermissionsDetail> {
    return this.repositorioService.getNodePermissions(nodeId);
  }

  @Put('nodos/:nodeId/permisos')
  @ApiOperation({
    summary: 'Actualizar herencia y permisos locales (ACL) de un nodo',
  })
  updateNodePermissions(
    @Param('nodeId') nodeId: string,
    @Body() dto: UpdateNodePermissionsDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNodePermissionsDetail> {
    return this.repositorioService.updateNodePermissions(
      nodeId,
      dto,
      user.username,
    );
  }

  // ==================== AUTORIDADES ====================

  @Get('autoridades')
  @ApiOperation({
    summary: 'Listar grupos y usuarios disponibles en Alfresco para asignar permisos',
  })
  listAutoridades(): Promise<RepositorioAutoridadesResponse> {
    return this.repositorioService.listAutoridades();
  }

  // ==================== PAPELERA ====================

  @Get('papelera')
  @ApiOperation({ summary: 'Listar nodos eliminados en la papelera de Alfresco' })
  listPapelera(
    @Query() query: ListPapeleraQueryDto,
  ): Promise<AlfrescoDeletedNodeList> {
    return this.repositorioService.listPapelera(query);
  }

  @Post('papelera/:nodeId/restaurar')
  @ApiOperation({ summary: 'Restaurar un nodo desde la papelera de Alfresco' })
  restoreDeletedNode(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.repositorioService.restoreDeletedNode(nodeId, user.username);
  }

  @Delete('papelera/:nodeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Purgar definitivamente un nodo de la papelera de Alfresco',
  })
  purgeDeletedNode(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.repositorioService.purgeDeletedNode(nodeId, user.username);
  }

  // ==================== MONITOR DEL SISTEMA ====================

  @Get('sistema/estado')
  @ApiOperation({
    summary:
      'Consultar estado en vivo de PostgreSQL, Keycloak, Alfresco, OpenSearch y métricas de almacenamiento',
  })
  getSistemaEstado(): Promise<RepositorioSistemaEstadoResponse> {
    return this.repositorioService.getSistemaEstado();
  }
}
