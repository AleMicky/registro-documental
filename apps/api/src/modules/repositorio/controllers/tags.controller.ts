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
  AlfrescoTag,
  AlfrescoTagList,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import { ListTagsQueryDto, TagPayloadDto } from '../dto/tags.dto';
import { TagsService } from '../services/tags.service';

@ApiTags('Repositorio (Etiquetas Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio')
export class TagsController {
  constructor(private readonly service: TagsService) {}

  @Get('tags')
  @ApiOperation({ summary: 'Listar catálogo global de etiquetas en Alfresco' })
  listTags(@Query() query: ListTagsQueryDto): Promise<AlfrescoTagList> {
    return this.service.listTags(query);
  }

  @Patch('tags/:tagId')
  @ApiOperation({ summary: 'Renombrar una etiqueta global en Alfresco' })
  updateTag(
    @Param('tagId') tagId: string,
    @Body() dto: TagPayloadDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoTag> {
    return this.service.updateTag(tagId, dto, user.username);
  }

  @Get('nodos/:nodeId/tags')
  @ApiOperation({ summary: 'Listar etiquetas asignadas a un nodo' })
  listNodeTags(@Param('nodeId') nodeId: string): Promise<AlfrescoTagList> {
    return this.service.listNodeTags(nodeId);
  }

  @Post('nodos/:nodeId/tags')
  @ApiOperation({ summary: 'Agregar una etiqueta a un nodo' })
  addNodeTag(
    @Param('nodeId') nodeId: string,
    @Body() dto: TagPayloadDto,
  ): Promise<AlfrescoTag> {
    return this.service.addNodeTag(nodeId, dto);
  }

  @Delete('nodos/:nodeId/tags/:tagId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar una etiqueta de un nodo' })
  removeNodeTag(
    @Param('nodeId') nodeId: string,
    @Param('tagId') tagId: string,
  ): Promise<void> {
    return this.service.removeNodeTag(nodeId, tagId);
  }
}
