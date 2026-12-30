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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DeletePermanentQueryDto } from '../../../common';
import type {
  AlfrescoNode,
  AlfrescoNodeList,
  AlfrescoNodePermissionsDetail,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  CreateRepoFolderDto,
  ListRepoChildrenQueryDto,
  UpdateNodePermissionsDto,
  UpdateRepoFolderDto,
} from '../dto/nodos.dto';
import { NodosService } from '../services/nodos.service';

@ApiTags('Repositorio (Administración Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio')
export class NodosController {
  constructor(private readonly nodosService: NodosService) {}

  @Get('nodos/:nodeId/hijos')
  @ApiOperation({
    summary: 'Listar carpetas o nodos hijos de un nodo en Alfresco',
  })
  listNodeChildren(
    @Param('nodeId') nodeId: string,
    @Query() query: ListRepoChildrenQueryDto,
  ): Promise<AlfrescoNodeList> {
    return this.nodosService.listNodeChildren(nodeId, query);
  }

  @Post('carpetas')
  @ApiOperation({ summary: 'Crear una nueva carpeta en el repositorio' })
  createFolder(
    @Body() dto: CreateRepoFolderDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.nodosService.createFolder(dto, user.username);
  }

  @Patch('carpetas/:folderId')
  @ApiOperation({ summary: 'Renombrar o actualizar metadatos de una carpeta' })
  updateFolder(
    @Param('folderId') folderId: string,
    @Body() dto: UpdateRepoFolderDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.nodosService.updateFolder(folderId, dto, user.username);
  }

  @Delete('carpetas/:folderId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una carpeta (papelera o permanente)' })
  deleteFolder(
    @Param('folderId') folderId: string,
    @Query() query: DeletePermanentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.nodosService.deleteFolder(
      folderId,
      query.permanent ?? false,
      user.username,
    );
  }

  @Get('nodos/:nodeId/permisos')
  @ApiOperation({
    summary: 'Obtener permisos heredados, locales y herencia de un nodo',
  })
  getNodePermissions(
    @Param('nodeId') nodeId: string,
  ): Promise<AlfrescoNodePermissionsDetail> {
    return this.nodosService.getNodePermissions(nodeId);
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
    return this.nodosService.updateNodePermissions(nodeId, dto, user.username);
  }
}
