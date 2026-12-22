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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  AlfrescoDeletedNode,
  AlfrescoDeletedNodeList,
  AlfrescoNode,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  BatchPapeleraDto,
  ListPapeleraQueryDto,
  RestoreDeletedNodeDto,
} from '../dto/papelera.dto';
import {
  type BatchPapeleraResult,
  PapeleraService,
} from '../services/papelera.service';

@ApiTags('Repositorio (Administración Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/papelera')
export class PapeleraController {
  constructor(private readonly papeleraService: PapeleraService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar nodos eliminados en la papelera de Alfresco',
  })
  listPapelera(
    @Query() query: ListPapeleraQueryDto,
  ): Promise<AlfrescoDeletedNodeList> {
    return this.papeleraService.listPapelera(query);
  }

  @Get(':nodeId')
  @ApiOperation({ summary: 'Obtener detalle de un nodo en la papelera' })
  getDeletedNode(@Param('nodeId') nodeId: string): Promise<AlfrescoDeletedNode> {
    return this.papeleraService.getDeletedNode(nodeId);
  }

  @Post('restaurar-lote')
  @ApiOperation({ summary: 'Restaurar múltiples nodos de la papelera por lote' })
  restoreBatch(
    @Body() dto: BatchPapeleraDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BatchPapeleraResult> {
    return this.papeleraService.restoreBatch(
      dto.nodeIds,
      user.username,
      dto.targetParentId,
    );
  }

  @Post('purgar-lote')
  @ApiOperation({ summary: 'Purgar múltiples nodos de la papelera por lote' })
  purgeBatch(
    @Body() dto: BatchPapeleraDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BatchPapeleraResult> {
    return this.papeleraService.purgeBatch(dto.nodeIds, user.username);
  }

  @Post(':nodeId/restaurar')
  @ApiOperation({ summary: 'Restaurar un nodo desde la papelera de Alfresco' })
  restoreDeletedNode(
    @Param('nodeId') nodeId: string,
    @Body() dto: RestoreDeletedNodeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.papeleraService.restoreDeletedNode(
      nodeId,
      user.username,
      dto?.targetParentId,
    );
  }

  @Delete(':nodeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Purgar definitivamente un nodo de la papelera de Alfresco',
  })
  purgeDeletedNode(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.papeleraService.purgeDeletedNode(nodeId, user.username);
  }
}
