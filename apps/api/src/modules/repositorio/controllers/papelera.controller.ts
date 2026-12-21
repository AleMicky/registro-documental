import {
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
  AlfrescoDeletedNodeList,
  AlfrescoNode,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import { ListPapeleraQueryDto } from '../dto/papelera.dto';
import { PapeleraService } from '../services/papelera.service';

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

  @Post(':nodeId/restaurar')
  @ApiOperation({ summary: 'Restaurar un nodo desde la papelera de Alfresco' })
  restoreDeletedNode(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoNode> {
    return this.papeleraService.restoreDeletedNode(nodeId, user.username);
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
