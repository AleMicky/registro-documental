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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  AlfrescoComment,
  AlfrescoCommentList,
} from '../../../integrations/alfresco';
import { KeycloakJwtGuard } from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  ComentarioPayloadDto,
  ListComentariosQueryDto,
} from '../dto/comentarios.dto';
import { ComentariosService } from '../services/comentarios.service';

@ApiTags('Repositorio (Comentarios Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/nodos/:nodeId/comentarios')
export class ComentariosController {
  constructor(private readonly service: ComentariosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar comentarios de un nodo en Alfresco' })
  listNodeComments(
    @Param('nodeId') nodeId: string,
    @Query() query: ListComentariosQueryDto,
  ): Promise<AlfrescoCommentList> {
    return this.service.listNodeComments(nodeId, query);
  }

  @Post()
  @ApiOperation({ summary: 'Agregar un comentario a un nodo' })
  addNodeComment(
    @Param('nodeId') nodeId: string,
    @Body() dto: ComentarioPayloadDto,
  ): Promise<AlfrescoComment> {
    return this.service.addNodeComment(nodeId, dto);
  }

  @Patch(':commentId')
  @ApiOperation({ summary: 'Editar un comentario existente en un nodo' })
  updateNodeComment(
    @Param('nodeId') nodeId: string,
    @Param('commentId') commentId: string,
    @Body() dto: ComentarioPayloadDto,
  ): Promise<AlfrescoComment> {
    return this.service.updateNodeComment(nodeId, commentId, dto);
  }

  @Delete(':commentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un comentario de un nodo' })
  deleteNodeComment(
    @Param('nodeId') nodeId: string,
    @Param('commentId') commentId: string,
  ): Promise<void> {
    return this.service.deleteNodeComment(nodeId, commentId);
  }
}
