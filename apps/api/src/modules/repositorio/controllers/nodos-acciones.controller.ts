import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { buildStreamableFile, DownloadAttachmentQueryDto } from '../../../common';
import type {
  AlfrescoDownloadStatus,
  AlfrescoNode,
  AlfrescoRendition,
  AlfrescoVersion,
  AlfrescoVersionList,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  CreateDownloadZipDto,
  CreateRenditionDto,
  LockNodeDto,
  MoveOrCopyNodeDto,
  RevertVersionDto,
} from '../dto/nodos-acciones.dto';
import { NodosAccionesService } from '../services/nodos-acciones.service';

@ApiTags('Repositorio (Operaciones Avanzadas de Nodos)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio')
export class NodosAccionesController {
  constructor(private readonly service: NodosAccionesService) {}

  @Get('nodos/:nodeId')
  @ApiOperation({ summary: 'Obtener detalle completo de un nodo en Alfresco' })
  getNodeDetail(@Param('nodeId') nodeId: string): Promise<AlfrescoNode> {
    return this.service.getNodeDetail(nodeId);
  }

  @Post('nodos/:nodeId/mover')
  @ApiOperation({ summary: 'Mover un nodo hacia otra carpeta destino' })
  moveNode(
    @Param('nodeId') nodeId: string,
    @Body() dto: MoveOrCopyNodeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.service.moveNode(nodeId, dto, user.username);
  }

  @Post('nodos/:nodeId/copiar')
  @ApiOperation({ summary: 'Copiar un nodo hacia otra carpeta destino' })
  copyNode(
    @Param('nodeId') nodeId: string,
    @Body() dto: MoveOrCopyNodeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.service.copyNode(nodeId, dto, user.username);
  }

  @Post('nodos/:nodeId/bloquear')
  @ApiOperation({ summary: 'Bloquear un nodo en Alfresco' })
  lockNode(
    @Param('nodeId') nodeId: string,
    @Body() dto: LockNodeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.service.lockNode(nodeId, dto, user.username);
  }

  @Post('nodos/:nodeId/desbloquear')
  @ApiOperation({ summary: 'Desbloquear un nodo en Alfresco' })
  unlockNode(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.service.unlockNode(nodeId, user.username);
  }

  @Get('nodos/:nodeId/versiones')
  @ApiOperation({ summary: 'Listar historial de versiones de un documento' })
  listVersions(@Param('nodeId') nodeId: string): Promise<AlfrescoVersionList> {
    return this.service.listVersions(nodeId);
  }

  @Get('nodos/:nodeId/versiones/:versionId/contenido')
  @ApiOperation({ summary: 'Descargar el contenido de una versión específica' })
  async downloadVersionContent(
    @Param('nodeId') nodeId: string,
    @Param('versionId') versionId: string,
    @Query() query: DownloadAttachmentQueryDto,
  ): Promise<StreamableFile> {
    const attachment = query.attachment ?? true;
    const downloaded = await this.service.downloadVersionContent(
      nodeId,
      versionId,
      attachment,
    );
    return buildStreamableFile({ ...downloaded, attachment });
  }

  @Post('nodos/:nodeId/versiones/:versionId/revertir')
  @ApiOperation({ summary: 'Revertir un documento a una versión anterior' })
  revertVersion(
    @Param('nodeId') nodeId: string,
    @Param('versionId') versionId: string,
    @Body() dto: RevertVersionDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoVersion> {
    return this.service.revertVersion(nodeId, versionId, dto, user.username);
  }

  @Delete('nodos/:nodeId/versiones/:versionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una versión específica del historial' })
  deleteVersion(
    @Param('nodeId') nodeId: string,
    @Param('versionId') versionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.deleteVersion(nodeId, versionId, user.username);
  }

  @Get('nodos/:nodeId/rendiciones')
  @ApiOperation({ summary: 'Listar rendiciones (pdf, doclib, imgpreview) de un nodo' })
  listRenditions(@Param('nodeId') nodeId: string): Promise<AlfrescoRendition[]> {
    return this.service.listRenditions(nodeId);
  }

  @Post('nodos/:nodeId/rendiciones')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Solicitar generación de una rendición en Alfresco' })
  createRendition(
    @Param('nodeId') nodeId: string,
    @Body() dto: CreateRenditionDto,
  ): Promise<void> {
    return this.service.createRendition(nodeId, dto);
  }

  @Get('nodos/:nodeId/rendiciones/:renditionId/contenido')
  @ApiOperation({ summary: 'Descargar o visualizar una rendición generada' })
  async downloadRenditionContent(
    @Param('nodeId') nodeId: string,
    @Param('renditionId') renditionId: string,
    @Query() query: DownloadAttachmentQueryDto,
  ): Promise<StreamableFile> {
    const attachment = query.attachment ?? false;
    const downloaded = await this.service.downloadRenditionContent(
      nodeId,
      renditionId,
      attachment,
    );
    return buildStreamableFile({ ...downloaded, attachment });
  }

  @Post('descargas-zip')
  @ApiOperation({ summary: 'Solicitar empaquetado ZIP de uno o varios nodos' })
  createDownloadZip(
    @Body() dto: CreateDownloadZipDto,
  ): Promise<AlfrescoDownloadStatus> {
    return this.service.createDownloadZip(dto);
  }

  @Get('descargas-zip/:downloadId')
  @ApiOperation({ summary: 'Consultar estado del empaquetado ZIP' })
  getDownloadStatus(
    @Param('downloadId') downloadId: string,
  ): Promise<AlfrescoDownloadStatus> {
    return this.service.getDownloadStatus(downloadId);
  }

  @Get('descargas-zip/:downloadId/contenido')
  @ApiOperation({ summary: 'Descargar el archivo ZIP generado' })
  async downloadZipContent(
    @Param('downloadId') downloadId: string,
  ): Promise<StreamableFile> {
    const downloaded = await this.service.downloadZipContent(downloadId);
    return buildStreamableFile({
      ...downloaded,
      fileName: downloaded.fileName ?? `repositorio-${downloadId.slice(0, 8)}.zip`,
      attachment: true,
    });
  }
}
